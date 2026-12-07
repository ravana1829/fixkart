(function () {
  const FK = window.FK;
  FK.renderHeader('cart');
  FK.renderFooter();
  const main = FK.$('#cartMain');

  function render() {
    const items = FK.cartItems();
    if (!items.length) {
      main.innerHTML = `<div class="card">${FK.emptyState('🛒', 'Your cart is empty', 'Cart காலியாக உள்ளது. Browse products and add something you like.', '<a class="btn" href="shop.html">Start shopping</a>')}</div>`;
      return;
    }
    const t = FK.cartTotals();
    main.innerHTML = `<div class="two-col">
      <div class="card">
        <div class="card-head"><h3>${items.length} item${items.length > 1 ? 's' : ''} in cart</h3><button class="btn btn-ghost btn-sm" id="clearCart">Clear cart</button></div>
        ${items.map(l => `<div class="cart-item">
          <a href="product.html?id=${l.p.id}" class="pimg" style="${FK.grad(l.p.cat)}"><span>${FK.cat(l.p.cat).icon}</span></a>
          <div><a href="product.html?id=${l.p.id}"><b>${FK.esc(l.p.name)}</b></a><br>
            <small class="muted">${FK.esc(l.p.brand)} · Warranty: ${FK.esc(l.p.warranty)}</small><br>
            ${l.p.stock < l.qty ? `<small class="err">Only ${l.p.stock} in stock now</small>` : `<small class="muted">${FK.money(l.p.price)} each</small>`}</div>
          <div class="right" style="text-align:right">
            <div class="qty"><button data-dec="${l.pid}">−</button><span>${l.qty}</span><button data-inc="${l.pid}">+</button></div>
            <div class="mt"><b>${FK.money(l.p.price * l.qty)}</b><br><button class="btn btn-ghost btn-sm mt" data-rm="${l.pid}">Remove</button></div>
          </div></div>`).join('')}
      </div>
      <aside class="card card-pad sticky">
        <h3>Order summary</h3>
        <div class="sum-row"><span>Subtotal</span><b>${FK.money(t.subtotal)}</b></div>
        <div class="sum-row"><span>Delivery</span><b>${t.delivery ? FK.money(t.delivery) : '<span style="color:var(--ok)">FREE</span>'}</b></div>
        ${t.savings > 0 ? `<div class="sum-row" style="color:var(--ok)"><span>You save</span><b>${FK.money(t.savings)}</b></div>` : ''}
        <div class="sum-row total"><span>Total</span><span>${FK.money(t.total)}</span></div>
        ${t.delivery ? `<p class="mt"><small class="muted">Add ${FK.money(FK.CONFIG.fees.freeAbove - t.subtotal)} more for free delivery.</small></p>` : ''}
        <a class="btn btn-accent btn-block btn-lg mt" href="checkout.html">Proceed to checkout</a>
        <a class="btn btn-ghost btn-block mt" href="shop.html">Continue shopping</a>
      </aside></div>`;
  }

  main.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const cart = FK.getCart();
    if (b.id === 'clearCart') { FK.setCart([]); }
    else if (b.dataset.inc) {
      const l = cart.find(x => x.pid === b.dataset.inc), p = FK.product(l.pid);
      if (l.qty < p.stock) l.qty++; else FK.toast('No more stock available', 'bad');
      FK.setCart(cart);
    } else if (b.dataset.dec) {
      const l = cart.find(x => x.pid === b.dataset.dec);
      l.qty--; FK.setCart(l.qty <= 0 ? cart.filter(x => x !== l) : cart);
    } else if (b.dataset.rm) { FK.setCart(cart.filter(x => x.pid !== b.dataset.rm)); FK.toast('Removed from cart'); }
    else return;
    render(); FK.renderHeader('cart');
  });
  render();
  FK.onSync = render;
})();
