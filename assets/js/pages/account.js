(function () {
  const FK = window.FK;
  FK.renderHeader('account');
  FK.renderFooter();
  const main = FK.$('#accMain');
  const u = FK.requireRole(['customer'], '#accMain');
  if (!u) return;
  FK.$('#accTitle').textContent = 'Hi, ' + u.name.split(' ')[0] + ' 👋';

  const TABS = [['profile', 'Profile'], ['orders', 'My Orders'], ['repairs', 'My Repairs'], ['support', 'Support']];
  const cur = () => (TABS.some(t => t[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'profile');

  function render() {
    const me = FK.userById(u.id);
    const d = FK.db();
    const tab = cur();
    const myOrders = d.orders.filter(o => o.customerId === me.id).sort((a, b) => b.createdAt - a.createdAt);
    const myRepairs = d.repairs.filter(r => r.customerId === me.id).sort((a, b) => b.createdAt - a.createdAt);
    const myTickets = d.tickets.filter(t => t.customerId === me.id).sort((a, b) => b.createdAt - a.createdAt);
    const pending = myRepairs.filter(r => r.status === 'Waiting for Approval' && !r.rejected);
    let body = '';

    if (tab === 'profile') body = `
      ${pending.length ? `<div class="notice warn mb"><span>⏳</span><span>${pending.length} repair estimate(s) waiting for your approval: ${pending.map(r => `<a class="link" href="track.html?id=${r.id}">${r.id}</a>`).join(', ')}</span></div>` : ''}
      <div class="stat-grid">
        <div class="stat"><span class="ic" style="background:var(--brand-soft)">📦</span><div><b>${myOrders.length}</b><small>Orders</small></div></div>
        <div class="stat"><span class="ic" style="background:var(--accent-soft)">🛠️</span><div><b>${myRepairs.filter(r => r.status !== 'Delivered').length}</b><small>Active repairs</small></div></div>
        <div class="stat"><span class="ic" style="background:var(--ok-soft)">✅</span><div><b>${myRepairs.filter(r => r.status === 'Delivered').length}</b><small>Completed repairs</small></div></div>
      </div>
      <form class="card card-pad" id="profF" style="max-width:720px"><h3>Profile details</h3>
        <div class="form-grid">
          <div class="field"><label>Name</label><input name="name" value="${FK.esc(me.name)}" required></div>
          <div class="field"><label>Email</label><input value="${FK.esc(me.email)}" disabled></div>
          <div class="field"><label>Mobile</label><input name="phone" maxlength="10" value="${FK.esc(me.phone || '')}"></div>
          <div class="field"><label>Pincode</label><input name="pincode" maxlength="6" value="${FK.esc(me.pincode || '')}"></div>
          <div class="field full"><label>Address</label><textarea name="address" style="min-height:70px">${FK.esc(me.address || '')}</textarea></div>
        </div><button class="btn">Save changes</button></form>`;

    if (tab === 'orders') body = myOrders.length ? `<div class="card table-wrap"><table class="table"><thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th></th></tr></thead><tbody>
      ${myOrders.map(o => `<tr><td class="mono">${o.id}</td><td>${FK.fmtDay(o.createdAt)}</td><td>${o.items.map(i => FK.esc(i.name) + ' ×' + i.qty).join('<br>')}</td>
      <td><b>${FK.money(o.total)}</b></td><td>${o.payment.method}<br>${FK.badge(o.payment.status)}</td><td>${FK.badge(o.status)}</td><td><a class="btn btn-sm btn-ghost" href="track.html?id=${o.id}">Track</a></td></tr>`).join('')}
      </tbody></table></div>` : `<div class="card">${FK.emptyState('📦', 'No orders yet', 'Your purchases will show here.', '<a class="btn" href="shop.html">Shop now</a>')}</div>`;

    if (tab === 'repairs') body = myRepairs.length ? `<div class="job-grid">${myRepairs.map(r => {
      const b = FK.repairBill(r);
      return `<a class="job-card" href="track.html?id=${r.id}" style="transition:.2s">
        <div class="top"><div class="dev">${FK.thumb(r.category)}<div><b>${FK.cat(r.category).name}</b><br><small class="muted">${FK.esc(r.brand)} ${FK.esc(r.model)}</small></div></div><span class="mono" style="font-weight:700;font-size:.82rem">${r.id}</span></div>
        <div class="progress"><i style="width:${FK.progressPct(r)}%"></i></div>
        <div class="row between">${FK.repairBadge(r)}<small class="muted">${b ? FK.money(b.total) : 'Estimate pending'}</small></div>
        ${r.status === 'Waiting for Approval' && !r.rejected ? '<span class="btn btn-ok btn-sm">Review & approve estimate →</span>' : ''}
        ${r.status === 'Out for Delivery' ? `<small>🔐 Delivery OTP: <b>${r.otp}</b></small>` : ''}
      </a>`;
    }).join('')}</div>` : `<div class="card">${FK.emptyState('🛠️', 'No repairs yet', 'Book your first doorstep repair.', '<a class="btn btn-accent" href="repair.html">Book a repair</a>')}</div>`;

    if (tab === 'support') body = `<div class="two-col">
      <div class="stack">${myTickets.length ? myTickets.map(t => `<div class="card card-pad"><div class="row between"><b>${FK.esc(t.subject)}</b>${FK.badge(t.status)}</div>
        <small class="muted">${t.id} · ${FK.fmtDate(t.createdAt)}${t.refId ? ' · Ref ' + FK.esc(t.refId) : ''}</small><p class="mt">${FK.esc(t.message)}</p>
        ${t.reply ? `<div class="notice ok"><span>💬</span><span><b>FixKart support:</b> ${FK.esc(t.reply)}</span></div>` : '<small class="muted">Our team will reply soon.</small>'}</div>`).join('')
        : `<div class="card">${FK.emptyState('💬', 'No support requests', 'Raise a ticket for delays, cancellations, refunds or complaints.')}</div>`}</div>
      <form class="card card-pad sticky" id="tkF"><h3>Raise a support request</h3>
        <div class="field"><label>Subject</label><select name="subject"><option>Repair delay</option><option>Order delivery delay</option><option>Refund / cancellation</option><option>Billing question</option><option>Complaint about service</option><option>Other</option></select></div>
        <div class="field"><label>Related ID (optional)</label><select name="refId"><option value="">— None —</option>${[...myRepairs, ...myOrders].map(x => `<option>${x.id}</option>`).join('')}</select></div>
        <div class="field"><label>Message</label><textarea name="message" required placeholder="Tell us what happened"></textarea></div>
        <button class="btn btn-block">Submit request</button>
        <p class="mt"><small class="muted">Or call ${FK.CONFIG.support}</small></p></form></div>`;

    main.innerHTML = `<div class="row between mb"><div class="tabs" style="margin:0">${TABS.map(t => `<a class="tab ${t[0] === tab ? 'active' : ''}" href="#${t[0]}">${t[1]}</a>`).join('')}</div>
      <button class="btn btn-ghost btn-sm" id="lo">Logout</button></div>${body}`;

    FK.$('#lo').onclick = () => { FK.logout(); location.href = 'index.html'; };
    const pf = FK.$('#profF');
    if (pf) pf.onsubmit = e => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(pf));
      if (v.phone && !/^[6-9]\d{9}$/.test(v.phone)) return FK.toast('Invalid mobile number', 'bad');
      if (v.pincode && !/^\d{6}$/.test(v.pincode)) return FK.toast('Invalid pincode', 'bad');
      Object.assign(FK.userById(u.id), { name: v.name.trim() || me.name, phone: v.phone, pincode: v.pincode, address: v.address.trim() });
      FK.save(); FK.toast('Profile saved'); FK.renderHeader('account'); render();
    };
    const tf = FK.$('#tkF');
    if (tf) tf.onsubmit = e => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(tf));
      if (v.message.trim().length < 5) return FK.toast('Please write a short message', 'bad');
      const id = FK.nextId('ticket');
      FK.db().tickets.push({ id, customerId: u.id, subject: v.subject, refId: v.refId, message: v.message.trim(), status: 'Open', reply: '', createdAt: Date.now() });
      FK.save();
      FK.notifyRole('admin', `New support ticket ${id}: ${v.subject}`, 'admin.html#support');
      FK.toast('Support request submitted (' + id + ')');
      render();
    };
  }
  window.addEventListener('hashchange', render);
  render();
  FK.onSync = render;
})();
