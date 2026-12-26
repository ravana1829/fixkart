(function () {
  const FK = window.FK;
  FK.renderHeader('shop');
  FK.renderFooter();
  const main = FK.$('#pdMain');
  let qty = 1;

  function render() {
    const p = FK.product(FK.qs('id'));
    if (!p) { main.innerHTML = FK.emptyState('😕', 'Product not found', 'It may have been removed.', '<a class="btn" href="shop.html">Back to shop</a>'); return; }
    document.title = p.name + ' – FixKart';
    const c = FK.cat(p.cat);
    const off = Math.round((1 - p.price / p.mrp) * 100);
    const stockTxt = p.stock <= 0 ? '<span class="badge b-red">Out of stock</span>' : p.stock < 5 ? `<span class="badge b-amber">Only ${p.stock} left</span>` : '<span class="badge b-green">In stock</span>';
    if (qty > Math.max(1, p.stock)) qty = Math.max(1, p.stock);
    const related = FK.db().products.filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 4);

    main.innerHTML = `
      <div class="crumbs"><a href="index.html">Home</a> / <a href="shop.html?cat=${p.cat}">${c.name}</a> / ${FK.esc(p.name)}</div>
      <div class="pd mt">
        <div class="pimg" style="${FK.grad(p.cat)}"><span>${FK.img(p.cat)}</span>${off > 0 ? `<em class="off">${off}% off</em>` : ''}</div>
        <div>
          <small class="muted">${FK.esc(p.brand)} · ${c.name} · ${c.ta}</small>
          <h1 style="font-size:clamp(1.5rem,3vw,2.1rem)">${FK.esc(p.name)}</h1>
          <div class="rating">${FK.stars(p.rating)} <small>${p.rating} rating</small></div>
          <div class="pd-price"><b>${FK.money(p.price)}</b>${p.mrp > p.price ? `<s class="muted">${FK.money(p.mrp)}</s><span class="badge b-green">Save ${FK.money(p.mrp - p.price)}</span>` : ''}</div>
          <div class="row">${stockTxt}<small class="muted">Inclusive of all taxes</small></div>
          <div class="pd-meta">
            <div>🛡️ Warranty<b>${FK.esc(p.warranty)}</b></div>
            <div>↩️ Return policy<b>${p.returnDays}-day replacement</b></div>
            <div>🚚 Delivery<b>${p.price >= FK.CONFIG.fees.freeAbove ? 'Free' : FK.money(FK.CONFIG.fees.delivery)} · 2–4 days</b></div>
            <div>🛠️ After-sales<b>Doorstep repair by FixKart</b></div>
          </div>
          <div class="row">
            <div class="qty"><button id="qMinus" aria-label="Decrease">−</button><span id="qVal">${qty}</span><button id="qPlus" aria-label="Increase">+</button></div>
            <button class="btn btn-lg" id="addBtn" ${p.stock <= 0 ? 'disabled' : ''}>Add to cart</button>
            <button class="btn btn-accent btn-lg" id="buyBtn" ${p.stock <= 0 ? 'disabled' : ''}>Buy now</button>
          </div>
          <p class="mt"><small class="muted">Already own a ${c.name.toLowerCase().replace(/s$/, '')} that needs fixing? <a class="link" href="repair.html?cat=${p.cat}">Book a repair →</a></small></p>
        </div>
      </div>
      <div class="grid grid-2 mt-lg">
        <div class="card card-pad"><h3>Specifications</h3><table class="spec-table">
          <tr><td>Brand</td><td>${FK.esc(p.brand)}</td></tr>
          ${Object.entries(p.specs || {}).map(([k, v]) => `<tr><td>${FK.esc(k)}</td><td>${FK.esc(v)}</td></tr>`).join('')}
          <tr><td>Warranty</td><td>${FK.esc(p.warranty)}</td></tr></table></div>
        <div class="card card-pad"><h3>About this product</h3><p>${FK.esc(p.desc)}</p>
          <div class="notice"><span>ℹ️</span><span>Returns accepted within ${p.returnDays} days for manufacturing defects or damage in transit. Product must be unused with original packaging.</span></div></div>
      </div>
      ${related.length ? `<div class="section-head mt-lg"><h2>You may also like</h2></div><div class="pgrid">${related.map(FK.productCard).join('')}</div>` : ''}`;

    FK.$('#qMinus').onclick = () => { qty = Math.max(1, qty - 1); FK.$('#qVal').textContent = qty; };
    FK.$('#qPlus').onclick = () => { qty = Math.min(p.stock, qty + 1); FK.$('#qVal').textContent = qty; };
    FK.$('#addBtn').onclick = () => {
      if (FK.addToCart(p.id, qty)) { FK.toast(`${qty} × added to cart`); FK.renderHeader('shop'); }
      else FK.toast('Not enough stock (check your cart)', 'bad');
    };
    FK.$('#buyBtn').onclick = () => {
      const inCart = FK.getCart().some(l => l.pid === p.id);
      if (inCart || FK.addToCart(p.id, qty)) location.href = 'cart.html';
      else FK.toast('Not enough stock', 'bad');
    };
  }
  render();
  FK.onSync = render;
})();
