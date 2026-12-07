(function () {
  const FK = window.FK;
  FK.renderHeader('track');
  FK.renderFooter();
  const main = FK.$('#trackMain');

  function searchBox(val) {
    const u = FK.user();
    const mine = u && u.role === 'customer'
      ? [...FK.db().repairs.filter(r => r.customerId === u.id), ...FK.db().orders.filter(o => o.customerId === u.id)].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6)
      : [];
    return `<form id="tForm" class="card card-pad mb"><div class="row">
      <input name="id" placeholder="Enter FK-RJ-2001 or FK-ORD-1001" value="${FK.esc(val || '')}" style="flex:1;min-width:220px;text-transform:uppercase">
      <button class="btn">Track</button></div>
      ${mine.length ? `<div class="row mt"><small class="muted">Your recent:</small>${mine.map(x => `<a class="badge b-gray" href="track.html?id=${x.id}">${x.id}</a>`).join('')}</div>` : ''}
      </form>`;
  }

  function render() {
    const id = (FK.qs('id') || '').trim().toUpperCase();
    let html = searchBox(id);
    if (id) {
      const job = FK.repair(id), order = FK.order(id);
      if (job) html += repairView(job);
      else if (order) html += orderView(order);
      else html += `<div class="card">${FK.emptyState('🔍', 'No repair or order found', 'Check the ID and try again. ID சரியாக உள்ளதா என்று பார்க்கவும்.')}</div>`;
    }
    main.innerHTML = html;
    FK.$('#tForm').onsubmit = e => {
      e.preventDefault();
      const v = e.target.id.value.trim().toUpperCase();
      if (v) { history.pushState(null, '', 'track.html?id=' + encodeURIComponent(v)); render(); }
    };
    bindActions();
  }

  function canSee(customerId) {
    const u = FK.user();
    return u && (u.id === customerId || u.role !== 'customer');
  }

  function repairView(job) {
    const u = FK.user();
    const owner = u && u.id === job.customerId;
    const full = canSee(job.customerId);
    const c = FK.cat(job.category);
    const bill = FK.repairBill(job);
    const cards = [];

    if (job.rejected && job.status !== 'Delivered')
      cards.push(`<div class="notice warn"><span>↩️</span><span>Estimate was rejected. Your product will be returned without repair. Only the inspection fee of ${FK.money(FK.CONFIG.fees.inspection)} is payable.</span></div>`);

    if (job.estimate && full) {
      const awaiting = job.status === 'Waiting for Approval' && !job.rejected;
      cards.push(`<div class="card"><div class="card-head"><h3>Repair estimate</h3>${awaiting ? FK.badge('Waiting for Approval') : job.rejected ? FK.badge('Rejected') : FK.badge('Approved')}</div>
        <div class="card-pad"><p><b>Fault found:</b> ${FK.esc(job.estimate.fault)}<br><small class="muted">Estimated completion: ${job.estimate.days} day(s) after approval${job.estimate.notes ? ' · ' + FK.esc(job.estimate.notes) : ''}</small></p>
        ${FK.estimateTable(job)}
        ${awaiting && owner ? `<div class="row mt"><button class="btn btn-ok" id="approveBtn">✓ Approve & continue</button><button class="btn btn-ghost" id="rejectBtn">Reject estimate</button></div>
          <p class="mt"><small class="muted">Customer approve செய்த பிறகே repair தொடங்கும்.</small></p>` : ''}
        ${awaiting && !owner && u ? '<p class="mt muted">Waiting for the customer to approve.</p>' : ''}</div></div>`);
    }

    if (job.payment && full)
      cards.push(`<div class="card card-pad"><h3>Payment</h3><div class="row between"><span>${FK.esc(job.payment.mode)} · ${FK.money(job.payment.amount)}${job.payment.ref ? ` · <small class="muted">${FK.esc(job.payment.ref)}</small>` : ''}</span>${FK.badge(job.payment.status)}</div></div>`);

    if (job.status === 'Out for Delivery' && owner)
      cards.push(`<div class="card card-pad center"><h3>Delivery OTP</h3><p class="muted">Share this OTP with the delivery partner only after you check the product.<br>Product-ஐ சரிபார்த்த பிறகே OTP கொடுக்கவும்.</p>
        <div class="otp">${job.otp}</div>${job.payment && job.payment.status === 'Pending' ? `<p class="mt"><b>Amount to pay on delivery: ${FK.money(job.payment.amount)}</b></p>` : ''}</div>`);

    if (job.status === 'Delivered' && full)
      cards.push(`<div class="card card-pad"><div class="row between"><div><h3 style="margin:0">Repair completed 🎉</h3><small class="muted">90-day service warranty on parts & labour</small></div>
        <button class="btn btn-ghost" id="invoiceBtn">🧾 View invoice</button></div></div>`);

    if (job.work && full) cards.push(`<div class="card card-pad"><h3>Work done</h3><p>${FK.esc(job.work.notes)}</p>${job.work.parts && job.work.parts.length ? `<small class="muted">Replaced: ${job.work.parts.map(FK.esc).join(', ')}</small>` : ''}</div>`);

    if (full) cards.push(`<div class="card card-pad"><h3>Booking details</h3><dl class="kv">
      <dt>Device</dt><dd>${c.icon} ${c.name} – ${FK.esc(job.brand)} ${FK.esc(job.model)}</dd>
      <dt>Problem</dt><dd>${FK.esc(job.problem)}</dd>
      ${job.issues && job.issues.length ? `<dt>Issues</dt><dd>${job.issues.map(FK.esc).join(', ')}</dd>` : ''}
      <dt>Pickup</dt><dd>${FK.esc(job.date)} · ${FK.esc(job.slot)}</dd>
      <dt>Address</dt><dd>${FK.esc(job.address)}, ${FK.esc(job.pincode)}</dd>
      ${job.condition ? `<dt>Condition at pickup</dt><dd>${FK.esc(job.condition)}</dd>` : ''}
      ${job.pickupPartnerId ? `<dt>Pickup partner</dt><dd>${FK.esc((FK.userById(job.pickupPartnerId) || {}).name)}</dd>` : ''}
      ${job.technicianId ? `<dt>Technician</dt><dd>${FK.esc((FK.userById(job.technicianId) || {}).name)}</dd>` : ''}
      </dl>${(job.photos && job.photos.length) || job.conditionPhoto ? `<div class="photo-row">${(job.photos || []).concat(job.conditionPhoto ? [job.conditionPhoto] : []).map(p => `<img src="${p}" alt="Product photo">`).join('')}</div>` : ''}</div>`);
    else cards.push(`<div class="notice"><span>🔒</span><span><a class="link" href="login.html?next=${encodeURIComponent('track.html?id=' + job.id)}">Login</a> as the customer to see estimate, payment and address details.</span></div>`);

    if (full) cards.push(`<div class="card card-pad"><h3>Activity log</h3>${FK.historyLog(job.history)}</div>`);

    return `<div class="card card-pad mb"><div class="row between">
        <div class="row">${FK.thumb(job.category)}<div><small class="muted">Repair Job</small><h2 style="margin:0">${job.id}</h2></div></div>
        <div style="text-align:right">${FK.repairBadge(job)}<br><small class="muted">Updated ${FK.ago(job.updatedAt)}</small></div></div>
        <div class="progress mt"><i style="width:${FK.progressPct(job)}%"></i></div>
        ${bill && full ? `<p class="mt" style="margin-bottom:0"><small class="muted">${job.rejected ? 'Payable' : 'Estimate'}: <b>${FK.money(bill.total)}</b></small></p>` : ''}</div>
      <div class="two-col track-cols">
        <div class="card card-pad"><h3>Repair status</h3><p class="muted"><small>Repair நிலைகள்</small></p>${FK.repairTimeline(job)}</div>
        <div class="stack">${cards.join('')}</div>
      </div>`;
  }

  function orderView(o) {
    const full = canSee(o.customerId);
    const u = FK.user();
    const cancelled = o.status === 'Cancelled';
    const idx = FK.ORDER_STATUSES.indexOf(o.status);
    const firstAt = {}; o.history.forEach(h => { if (!firstAt[h.status]) firstAt[h.status] = h.at; });
    const tl = cancelled ? `<div class="notice bad"><span>✕</span><span>This order was cancelled on ${FK.fmtDate(firstAt.Cancelled)}.</span></div>`
      : `<ol class="timeline">${FK.ORDER_STATUSES.map((s, i) => {
        const cls = i < idx || o.status === 'Delivered' ? 'done' : i === idx ? 'current' : 'pending';
        return `<li class="${cls}"><span class="dot">${cls === 'done' ? '✓' : i + 1}</span><b>${s}</b><small>${firstAt[s] ? FK.fmtDate(firstAt[s]) : ''}</small></li>`;
      }).join('')}</ol>`;
    return `<div class="card card-pad mb"><div class="row between">
        <div><small class="muted">Order</small><h2 style="margin:0">${o.id}</h2><small class="muted">Placed ${FK.fmtDate(o.createdAt)}</small></div>
        <div>${FK.badge(o.status)}</div></div></div>
      <div class="two-col track-cols">
        <div class="card card-pad"><h3>Order status</h3>${tl}
          ${u && u.id === o.customerId && o.status === 'Placed' ? '<button class="btn btn-ghost btn-sm mt" id="cancelOrder">Cancel order</button>' : ''}</div>
        <div class="stack">${full ? `
          <div class="card"><div class="card-head"><h3>Items</h3><span>${o.payment.method} · ${FK.badge(o.payment.status)}</span></div>
          ${o.items.map(i => { const p = FK.product(i.pid); return `<div class="cart-item" style="grid-template-columns:56px 1fr auto">${p ? FK.thumb(p.cat) : ''}<div><b>${FK.esc(i.name)}</b><br><small class="muted">${FK.money(i.price)} × ${i.qty}</small></div><b>${FK.money(i.price * i.qty)}</b></div>`; }).join('')}
          <div class="card-pad" style="border-top:1px solid var(--line)"><div class="sum-row"><span>Subtotal</span><b>${FK.money(o.subtotal)}</b></div>
          <div class="sum-row"><span>Delivery</span><b>${o.delivery ? FK.money(o.delivery) : 'FREE'}</b></div>
          <div class="sum-row total"><span>Total</span><span>${FK.money(o.total)}</span></div></div></div>
          <div class="card card-pad"><h3>Delivery address</h3><p style="margin:0"><b>${FK.esc(o.name)}</b> · ${FK.esc(o.phone)}<br>${FK.esc(o.address)}, ${FK.esc(o.city)} – ${FK.esc(o.pincode)}</p></div>`
          : `<div class="notice"><span>🔒</span><span><a class="link" href="login.html?next=${encodeURIComponent('track.html?id=' + o.id)}">Login</a> to see items and address.</span></div>`}
        </div></div>`;
  }

  function bindActions() {
    const id = (FK.qs('id') || '').trim().toUpperCase();
    const job = FK.repair(id);
    const ap = FK.$('#approveBtn'), rj = FK.$('#rejectBtn'), inv = FK.$('#invoiceBtn'), co = FK.$('#cancelOrder');

    if (ap) ap.onclick = () => {
      const total = FK.repairBill(job).total;
      const m = FK.modal('Approve estimate', `<p>Total payable: <b>${FK.money(total)}</b>. How would you like to pay?</p>
        <label class="pay-opt"><input type="radio" name="rp" value="UPI" checked><div><b>Pay now – UPI</b><small>Instant & secure</small></div></label>
        <label class="pay-opt"><input type="radio" name="rp" value="Card"><div><b>Pay now – Card</b><small>Credit / debit card</small></div></label>
        <label class="pay-opt"><input type="radio" name="rp" value="Pay on delivery"><div><b>Pay on delivery</b><small>Pay when the repaired product is returned</small></div></label>`,
        { foot: '<button class="btn btn-ghost" data-c>Cancel</button><button class="btn btn-ok" data-ok>Approve</button>' });
      m.el.querySelector('[data-c]').onclick = m.close;
      m.el.querySelector('[data-ok]').onclick = async () => {
        const method = m.el.querySelector('input[name=rp]:checked').value;
        m.close();
        let payment;
        if (method === 'Pay on delivery') payment = { mode: method, status: 'Pending', amount: total, ref: '', at: Date.now() };
        else {
          const r = await FK.payFlow(total, method);
          const pay = FK.addPayment('repair', job.id, total, method, 'Paid');
          payment = { mode: method, status: 'Paid', amount: total, ref: pay.id + ' / ' + r.ref, at: Date.now() };
        }
        const j = FK.repair(job.id);
        j.payment = payment;
        FK.setRepairStatus(j, 'Repair in Progress', 'Estimate approved' + (payment.status === 'Paid' ? ', paid via ' + method : ', pay on delivery'));
        FK.save();
        FK.notify(j.technicianId, `${j.id} approved by customer – start repair`, 'technician.html');
        FK.notifyRole('admin', `${j.id} estimate approved (${FK.money(total)})`, 'admin.html#repairs');
        FK.toast('Estimate approved. Repair has started!');
        render(); FK.renderHeader('track');
      };
    };
    if (rj) rj.onclick = async () => {
      const ok = await FK.confirm('Reject estimate?', `Your product will be returned without repair. An inspection fee of <b>${FK.money(FK.CONFIG.fees.inspection)}</b> is payable on delivery.`, 'Reject & return', true);
      if (!ok) return;
      const j = FK.repair(job.id);
      j.rejected = true;
      j.payment = { mode: 'Pay on delivery', status: 'Pending', amount: FK.CONFIG.fees.inspection, ref: '', at: Date.now() };
      j.history.push({ status: 'Waiting for Approval', at: Date.now(), note: 'Estimate rejected by customer – return without repair', by: FK.user().name });
      j.updatedAt = Date.now();
      FK.save();
      FK.notify(j.technicianId, `${j.id} estimate rejected – prepare for return`, 'technician.html');
      FK.notifyRole('admin', `${j.id} estimate rejected by customer`, 'admin.html#repairs');
      FK.toast('Estimate rejected. We will return your product.');
      render();
    };
    if (inv) inv.onclick = () => {
      const m = FK.modal('Invoice', FK.invoiceHtml(FK.repair(id)), { wide: true, foot: '<button class="btn" data-p>🖨️ Print / Save PDF</button>' });
      m.el.querySelector('[data-p]').onclick = () => window.print();
    };
    if (co) co.onclick = async () => {
      if (!(await FK.confirm('Cancel order?', 'The order will be cancelled. Any online payment will be refunded in 5–7 days.', 'Cancel order', true))) return;
      const o = FK.order(id);
      o.status = 'Cancelled';
      o.history.push({ status: 'Cancelled', at: Date.now(), note: 'Cancelled by customer', by: FK.user().name });
      o.items.forEach(i => { const p = FK.product(i.pid); if (p) p.stock += i.qty; });
      if (o.payment.status === 'Paid') o.payment.status = 'Refund initiated';
      FK.save();
      FK.notifyRole('admin', `${o.id} cancelled by customer`, 'admin.html#orders');
      FK.toast('Order cancelled');
      render();
    };
  }

  window.addEventListener('popstate', render);
  render();
  FK.onSync = render;
})();
