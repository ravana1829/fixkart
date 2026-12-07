(function () {
  const FK = window.FK;
  FK.renderHeader('cart');
  FK.renderFooter();
  const main = FK.$('#coMain');
  const u = FK.requireRole(['customer'], '#coMain');
  if (!u) return;

  const items = FK.cartItems();
  if (!items.length) {
    main.innerHTML = `<div class="card">${FK.emptyState('🛒', 'Nothing to checkout', 'Your cart is empty.', '<a class="btn" href="shop.html">Go shopping</a>')}</div>`;
    return;
  }
  const t = FK.cartTotals();

  main.innerHTML = `<form id="coForm" class="two-col" novalidate>
    <div class="stack">
      <div class="card card-pad"><h3>1. Delivery address</h3><p class="muted">Delivery address – பொருள் அனுப்ப வேண்டிய முகவரி</p>
        <div class="form-grid">
          <div class="field"><label>Full name</label><input name="name" required value="${FK.esc(u.name)}"></div>
          <div class="field"><label>Mobile number</label><input name="phone" required pattern="[6-9][0-9]{9}" maxlength="10" value="${FK.esc(u.phone || '')}"></div>
          <div class="field full"><label>Address (house no, street, area)</label><textarea name="address" required style="min-height:70px">${FK.esc(u.address || '')}</textarea></div>
          <div class="field"><label>Pincode</label><input name="pincode" required pattern="[0-9]{6}" maxlength="6" value="${FK.esc(u.pincode || '')}"></div>
          <div class="field"><label>City</label><input name="city" required value="${FK.CONFIG.city}"></div>
        </div>
        <label class="check"><input type="checkbox" name="save" checked> Save this address to my account</label>
      </div>
      <div class="card card-pad"><h3>2. Payment method</h3>
        <label class="pay-opt"><input type="radio" name="pay" value="UPI" checked><div><b>UPI</b><small>Google Pay, PhonePe, Paytm, BHIM</small></div></label>
        <label class="pay-opt"><input type="radio" name="pay" value="Card"><div><b>Credit / Debit card</b><small>You'll be redirected to the secure payment gateway</small></div></label>
        <label class="pay-opt"><input type="radio" name="pay" value="COD"><div><b>Cash / UPI on delivery</b><small>Pay when the product arrives</small></div></label>
        <div class="notice mt"><span>🔒</span><span>FixKart never asks for or stores your card PIN, CVV or UPI PIN. (Demo build: payment is simulated.)</span></div>
      </div>
    </div>
    <aside class="card card-pad sticky">
      <h3>Order summary</h3>
      ${items.map(l => `<div class="sum-row"><span>${FK.esc(l.p.name)} × ${l.qty}</span><b>${FK.money(l.p.price * l.qty)}</b></div>`).join('')}
      <hr class="sep">
      <div class="sum-row"><span>Subtotal</span><b>${FK.money(t.subtotal)}</b></div>
      <div class="sum-row"><span>Delivery</span><b>${t.delivery ? FK.money(t.delivery) : 'FREE'}</b></div>
      <div class="sum-row total"><span>Total</span><span>${FK.money(t.total)}</span></div>
      <p class="err" id="coErr"></p>
      <button class="btn btn-accent btn-block btn-lg" type="submit">Place order · ${FK.money(t.total)}</button>
      <p class="mt"><small class="muted">By placing the order you agree to FixKart's return & cancellation policy.</small></p>
    </aside></form>`;

  FK.$('#coForm').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, err = FK.$('#coErr');
    const v = Object.fromEntries(new FormData(f));
    err.textContent = '';
    if (!v.name.trim() || !v.address.trim()) return (err.textContent = 'Please fill your name and address.');
    if (!/^[6-9]\d{9}$/.test(v.phone)) return (err.textContent = 'Enter a valid 10-digit mobile number.');
    if (!/^\d{6}$/.test(v.pincode)) return (err.textContent = 'Enter a valid 6-digit pincode.');
    // stock re-check
    const bad = FK.cartItems().find(l => l.qty > l.p.stock);
    if (bad) return (err.textContent = `Only ${bad.p.stock} left of ${bad.p.name}. Update your cart.`);

    let payment = { method: v.pay, status: 'Pending', ref: '' };
    if (v.pay !== 'COD') {
      const r = await FK.payFlow(t.total, v.pay);
      payment = { method: v.pay, status: 'Paid', ref: r.ref };
    }
    const d = FK.db();
    const id = FK.nextId('order');
    const order = {
      id, customerId: u.id,
      items: FK.cartItems().map(l => ({ pid: l.pid, name: l.p.name, price: l.p.price, qty: l.qty })),
      subtotal: t.subtotal, delivery: t.delivery, total: t.total,
      name: v.name.trim(), phone: v.phone, address: v.address.trim(), pincode: v.pincode, city: v.city.trim(),
      payment, status: 'Placed',
      history: [{ status: 'Placed', at: Date.now(), note: 'Payment: ' + v.pay, by: u.name }],
      createdAt: Date.now()
    };
    order.items.forEach(i => { const p = FK.product(i.pid); p.stock -= i.qty; });
    d.orders.push(order);
    if (payment.status === 'Paid') FK.addPayment('order', id, t.total, v.pay, 'Paid');
    if (v.save) { u.address = order.address; u.pincode = order.pincode; u.phone = order.phone; }
    FK.save();
    FK.setCart([]);
    FK.notifyRole('admin', `New order ${id} – ${FK.money(t.total)}`, 'admin.html#orders');
    FK.notify(u.id, `Order ${id} placed successfully`, 'track.html?id=' + id);
    FK.renderHeader('cart');
    window.scrollTo(0, 0);
    main.innerHTML = `<div class="card success-box"><div class="big">✓</div><h2>Order placed!</h2>
      <p class="muted">Thank you, ${FK.esc(order.name)}. உங்கள் order வெற்றிகரமாக பதிவு செய்யப்பட்டது.</p>
      <div class="idbox">${id}</div>
      <p>${payment.status === 'Paid' ? `Paid ${FK.money(t.total)} via ${v.pay}` : `Pay ${FK.money(t.total)} on delivery`} · Delivery in 2–4 days</p>
      <div class="row" style="justify-content:center"><a class="btn" href="track.html?id=${id}">Track order</a><a class="btn btn-ghost" href="shop.html">Continue shopping</a></div></div>`;
  };
})();
