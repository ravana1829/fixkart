(function () {
  const FK = window.FK;
  FK.renderHeader('panel');
  const u = FK.requireRole(['delivery'], '#panel');
  if (!u) return;

  const SECTIONS = [
    { key: 'pickups', label: 'Pickups', icon: '📤' },
    { key: 'deliveries', label: 'Return deliveries', icon: '📦' },
    { key: 'history', label: 'Completed', icon: '✅' }
  ];
  const cur = () => (SECTIONS.some(s => s.key === location.hash.slice(1)) ? location.hash.slice(1) : 'pickups');

  function lists() {
    const d = FK.db();
    return {
      pickups: d.repairs.filter(r => r.pickupPartnerId === u.id && ['Pickup Assigned', 'Picked Up'].includes(r.status)),
      deliveries: d.repairs.filter(r => r.deliveryPartnerId === u.id && ['Ready for Delivery', 'Out for Delivery'].includes(r.status)),
      history: d.repairs.filter(r => (r.deliveryPartnerId === u.id && r.status === 'Delivered') ||
        (r.pickupPartnerId === u.id && FK.REPAIR_STATUSES.indexOf(r.status) >= FK.REPAIR_STATUSES.indexOf('Received at Centre')))
    };
  }

  function render() {
    const L = lists(), sec = cur();
    FK.$('#panel').innerHTML = FK.panelShell(u, 'Delivery partner', SECTIONS.map(s => ({ ...s, count: s.key !== 'history' ? L[s.key].length : 0 })), sec);
    FK.bindPanelLogout();
    const list = L[sec].sort((a, b) => b.updatedAt - a.updatedAt);
    const pm = FK.$('#pm');
    pm.innerHTML = `<div class="panel-head"><div><h1>${SECTIONS.find(s => s.key === sec).label}</h1><small class="muted">Collect safely · record condition · confirm handover with OTP</small></div></div>
      ${list.length ? `<div class="job-grid">${list.map(card).join('')}</div>` : `<div class="card">${FK.emptyState('🛵', 'No tasks here', 'New tasks assigned by admin will appear here.')}</div>`}`;
    pm.onclick = e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const r = FK.repair(b.dataset.id);
      ({ pickup, drop, start, handover })[b.dataset.act](r);
    };
  }

  function card(r) {
    const cu = FK.userById(r.customerId) || {};
    const act = r.status === 'Pickup Assigned' && r.pickupPartnerId === u.id ? ['pickup', '📸 Confirm pickup']
      : r.status === 'Picked Up' && r.pickupPartnerId === u.id ? ['drop', '📥 Hand over at repair centre']
      : r.status === 'Ready for Delivery' && r.deliveryPartnerId === u.id ? ['start', '🚚 Start delivery']
      : r.status === 'Out for Delivery' && r.deliveryPartnerId === u.id ? ['handover', '🔐 Verify OTP & hand over'] : null;
    const collect = r.payment && r.payment.status === 'Pending' && ['Ready for Delivery', 'Out for Delivery'].includes(r.status);
    return `<div class="job-card"><div class="top"><div class="dev">${FK.thumb(r.category)}<div><b>${FK.cat(r.category).name}</b><br><small class="muted">${FK.esc(r.brand)} ${FK.esc(r.model)}</small></div></div><span class="mono" style="font-weight:700;font-size:.82rem">${r.id}</span></div>
      <div class="meta"><span>👤 <b>${FK.esc(cu.name)}</b> · <a class="link" href="tel:${FK.esc(r.phone)}">📞 ${FK.esc(r.phone)}</a></span>
        <span>📍 ${FK.esc(r.address)}, ${FK.esc(r.pincode)}</span>
        ${r.status === 'Pickup Assigned' ? `<span>🗓️ ${FK.esc(r.date)} · ${FK.esc(r.slot)}</span>` : ''}
        ${r.condition ? `<span>📸 ${FK.esc(r.condition)}</span>` : ''}
        ${collect ? `<span class="badge b-amber">Collect ${FK.money(r.payment.amount)} on delivery</span>` : ''}</div>
      <div class="row between">${FK.repairBadge(r)}<small class="muted">${FK.ago(r.updatedAt)}</small></div>
      ${act ? `<button class="btn btn-sm btn-block" data-act="${act[0]}" data-id="${r.id}">${act[1]}</button>` : ''}</div>`;
  }

  function done(msg) { FK.save(); FK.toast(msg); render(); }

  function pickup(r) {
    let photo = '';
    const m = FK.modal(`Confirm pickup · ${r.id}`, `<form id="pkF">
      <div class="notice warn mb"><span>📸</span><span>Check the product with the customer and record its condition before taking it. பொருளின் நிலையை பதிவு செய்யவும்.</span></div>
      <div class="field"><label>Product condition</label><textarea name="cond" required placeholder="Scratches, dents, missing parts, accessories handed over…"></textarea></div>
      <div class="field"><label>Condition photo</label><input type="file" accept="image/*" capture="environment" id="pkPhoto"><div class="photo-row" id="pkPrev"></div></div>
      <label class="check"><input type="checkbox" name="ok"> Customer has seen and agreed to the recorded condition</label><p class="err" id="pkErr"></p></form>`,
      { foot: '<button class="btn" data-s>Confirm pickup</button>' });
    FK.$('#pkPhoto').onchange = async e => {
      if (!e.target.files[0]) return;
      photo = await FK.readPhoto(e.target.files[0]);
      FK.$('#pkPrev').innerHTML = `<img src="${photo}" alt="">`;
    };
    m.el.querySelector('[data-s]').onclick = () => {
      const f = FK.$('#pkF');
      if (f.cond.value.trim().length < 3) return (FK.$('#pkErr').textContent = 'Record the product condition.');
      if (!f.ok.checked) return (FK.$('#pkErr').textContent = 'Confirm the customer agreed to the condition.');
      const j = FK.repair(r.id);
      j.condition = f.cond.value.trim(); j.conditionPhoto = photo;
      FK.setRepairStatus(j, 'Picked Up', 'Condition: ' + j.condition);
      FK.notify(j.customerId, `${j.id} picked up by ${u.name}`, 'track.html?id=' + j.id);
      m.close(); done('Pickup confirmed');
    };
  }

  async function drop(r) {
    if (!(await FK.confirm('Hand over at centre?', `Confirm ${r.id} has been handed over to the repair centre.`, 'Confirm handover'))) return;
    const j = FK.repair(r.id);
    FK.setRepairStatus(j, 'Received at Centre', 'Dropped by ' + u.name);
    if (j.technicianId) FK.notify(j.technicianId, `${j.id} reached the centre – ready for inspection`, 'technician.html');
    else FK.notifyRole('admin', `${j.id} at centre – assign a technician`, 'admin.html#repairs');
    FK.notify(j.customerId, `${j.id} received at our repair centre`, 'track.html?id=' + j.id);
    done('Handed over at centre');
  }

  function start(r) {
    const j = FK.repair(r.id);
    j.otp = FK.otp();
    FK.setRepairStatus(j, 'Out for Delivery', 'Partner: ' + u.name);
    FK.notify(j.customerId, `${j.id} is out for delivery. Your OTP is ${j.otp}`, 'track.html?id=' + j.id);
    done('Delivery started – OTP sent to customer');
  }

  function handover(r) {
    const due = r.payment && r.payment.status === 'Pending' ? r.payment.amount : 0;
    const m = FK.modal(`Hand over · ${r.id}`, `<form id="hoF">
      <div class="field"><label>Enter customer's 4-digit OTP</label><input name="otp" maxlength="4" inputmode="numeric" style="font-size:1.6rem;letter-spacing:.5em;text-align:center" autocomplete="off"></div>
      ${due ? `<label class="check"><input type="checkbox" name="paid"> I collected <b>${FK.money(due)}</b> from the customer (cash / UPI)</label>` : '<div class="notice ok"><span>✓</span><span>Already paid online. Nothing to collect.</span></div>'}
      <p class="err" id="hoErr"></p><p><small class="muted">Demo tip: the customer sees the OTP on their tracking page and in notifications.</small></p></form>`,
      { foot: '<button class="btn btn-ok" data-s>Verify & complete delivery</button>' });
    m.el.querySelector('[data-s]').onclick = () => {
      const f = FK.$('#hoF');
      const j = FK.repair(r.id);
      if (f.otp.value.trim() !== j.otp) return (FK.$('#hoErr').textContent = 'Wrong OTP. Ask the customer to check their tracking page.');
      if (due && !f.paid.checked) return (FK.$('#hoErr').textContent = 'Collect the payment before handing over.');
      if (due) {
        const pay = FK.addPayment('repair', j.id, due, 'Cash/UPI on delivery', 'Paid');
        j.payment.status = 'Paid'; j.payment.ref = pay.id;
      }
      FK.setRepairStatus(j, 'Delivered', 'OTP verified' + (due ? ', collected ' + FK.money(due) : ''));
      FK.notify(j.customerId, `${j.id} delivered. Thank you for choosing FixKart!`, 'track.html?id=' + j.id);
      FK.notifyRole('admin', `${j.id} delivered`, 'admin.html#repairs');
      m.close(); done('Delivered successfully 🎉');
    };
  }

  window.addEventListener('hashchange', render);
  render();
  FK.onSync = render;
})();
