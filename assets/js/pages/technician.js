(function () {
  const FK = window.FK;
  FK.renderHeader('panel');
  const u = FK.requireRole(['technician'], '#panel');
  if (!u) return;

  const SECTIONS = [
    { key: 'active', label: 'My active jobs', icon: '🔧' },
    { key: 'done', label: 'Completed', icon: '✅' }
  ];
  const QC = ['Powers on normally', 'Reported fault no longer occurs', 'No leakage / overheating / noise', 'Cleaned, reassembled & packed'];
  const cur = () => (location.hash.slice(1) === 'done' ? 'done' : 'active');
  const AT_CENTRE = ['Received at Centre', 'Under Inspection', 'Estimate Sent', 'Waiting for Approval', 'Repair in Progress', 'Quality Testing'];

  function nextStep(r) {
    if (['Booking Confirmed', 'Pickup Assigned', 'Picked Up'].includes(r.status)) return ['⏳ Waiting for product to reach centre', ''];
    if (r.status === 'Received at Centre') return ['Start inspection', 'inspect'];
    if (r.status === 'Under Inspection') return ['Prepare estimate', 'estimate'];
    if (r.status === 'Waiting for Approval' || r.status === 'Estimate Sent') return r.rejected ? ['Return without repair', 'return'] : ['⏳ Waiting for customer approval', ''];
    if (r.status === 'Repair in Progress') return ['Record work & send to QC', 'work'];
    if (r.status === 'Quality Testing') return ['Run quality test', 'qc'];
    return ['', ''];
  }

  function render() {
    const d = FK.db();
    const mine = d.repairs.filter(r => r.technicianId === u.id);
    const active = mine.filter(r => !['Ready for Delivery', 'Out for Delivery', 'Delivered'].includes(r.status));
    const done = mine.filter(r => ['Ready for Delivery', 'Out for Delivery', 'Delivered'].includes(r.status));
    const sec = cur();
    FK.$('#panel').innerHTML = FK.panelShell(u, 'Technician', SECTIONS.map(s => ({ ...s, count: s.key === 'active' ? active.filter(r => nextStep(r)[1]).length : 0 })), sec);
    FK.bindPanelLogout();
    const list = (sec === 'active' ? active : done).sort((a, b) => b.updatedAt - a.updatedAt);
    const pm = FK.$('#pm');
    pm.innerHTML = `<div class="panel-head"><div><h1>${sec === 'active' ? 'My active jobs' : 'Completed jobs'}</h1><small class="muted">Inspect → estimate → repair → quality test · பரிசோதனை, செலவு, repair, சோதனை</small></div></div>
      ${sec === 'active' ? `<div class="stat-grid">
        <div class="stat"><span class="ic" style="background:var(--brand-soft)">📥</span><div><b>${active.filter(r => AT_CENTRE.includes(r.status)).length}</b><small>At centre</small></div></div>
        <div class="stat"><span class="ic" style="background:var(--warn-soft)">⏳</span><div><b>${active.filter(r => r.status === 'Waiting for Approval' && !r.rejected).length}</b><small>Awaiting approval</small></div></div>
        <div class="stat"><span class="ic" style="background:var(--ok-soft)">✅</span><div><b>${done.length}</b><small>Completed</small></div></div></div>` : ''}
      ${list.length ? `<div class="job-grid">${list.map(r => {
        const [label, act] = nextStep(r);
        return `<div class="job-card"><div class="top"><div class="dev">${FK.thumb(r.category)}<div><b>${FK.cat(r.category).name}</b><br><small class="muted">${FK.esc(r.brand)} ${FK.esc(r.model)}</small></div></div><span class="mono" style="font-weight:700;font-size:.82rem">${r.id}</span></div>
          <div class="meta"><span>🗒️ ${FK.esc(r.problem)}</span>${r.condition ? `<span>📸 ${FK.esc(r.condition)}</span>` : ''}${r.dataConsent ? '<span>🛡️ Customer data: do not access or reset without permission</span>' : ''}</div>
          <div class="row between">${FK.repairBadge(r)}<small class="muted">${FK.ago(r.updatedAt)}</small></div>
          <div class="row">${act ? `<button class="btn btn-sm" data-act="${act}" data-id="${r.id}">${label}</button>` : label ? `<small class="muted">${label}</small>` : ''}
          <button class="btn btn-sm btn-ghost" data-view="${r.id}">Details</button></div></div>`;
      }).join('')}</div>` : `<div class="card">${FK.emptyState(sec === 'active' ? '🧰' : '📁', sec === 'active' ? 'No active jobs' : 'Nothing completed yet', sec === 'active' ? 'Admin will assign repair jobs to you.' : 'Finished jobs appear here.')}</div>`}`;

    pm.onclick = e => {
      const v = e.target.closest('[data-view]'); if (v) return details(v.dataset.view);
      const b = e.target.closest('[data-act]'); if (!b) return;
      const r = FK.repair(b.dataset.id);
      ({ inspect, estimate, work, qc, return: returnNoRepair })[b.dataset.act](r);
    };
  }

  function done(msg) { FK.save(); FK.toast(msg); render(); }

  function details(id) {
    const r = FK.repair(id);
    FK.modal(`${r.id} · ${FK.cat(r.category).name}`, `<dl class="kv"><dt>Device</dt><dd>${FK.esc(r.brand)} ${FK.esc(r.model)}</dd><dt>Problem</dt><dd>${FK.esc(r.problem)}</dd>
      ${r.issues && r.issues.length ? `<dt>Issues</dt><dd>${r.issues.map(FK.esc).join(', ')}</dd>` : ''}<dt>Condition</dt><dd>${FK.esc(r.condition || '—')}</dd></dl>
      ${(r.photos || []).length || r.conditionPhoto ? `<div class="photo-row">${(r.photos || []).concat(r.conditionPhoto ? [r.conditionPhoto] : []).map(p => `<img src="${p}" alt="">`).join('')}</div>` : ''}
      ${r.estimate ? `<hr class="sep"><h3>Estimate</h3><p>${FK.esc(r.estimate.fault)}</p>${FK.estimateTable(r)}` : ''}
      <hr class="sep"><h3>History</h3>${FK.historyLog(r.history)}`, { wide: true });
  }

  function inspect(r) {
    FK.setRepairStatus(r, 'Under Inspection', 'Inspection started');
    FK.notify(r.customerId, `${r.id} is under inspection`, 'track.html?id=' + r.id);
    done('Inspection started – prepare the estimate');
  }

  function estimate(r) {
    const m = FK.modal(`Estimate · ${r.id}`, `<form id="eF">
      <div class="field"><label>Fault found</label><textarea name="fault" required style="min-height:70px" placeholder="e.g. Compressor relay failed"></textarea></div>
      <label class="label">Parts required</label><div id="partsBox" class="mt"></div>
      <button type="button" class="btn btn-ghost btn-sm mb" id="addPart">+ Add part</button>
      <div class="form-grid"><div class="field"><label>Labour charge (₹)</label><input name="labour" type="number" min="0" value="400" required></div>
      <div class="field"><label>Days to complete after approval</label><input name="days" type="number" min="1" value="2" required></div></div>
      <div class="field"><label>Notes for customer (optional)</label><input name="notes"></div>
      <div class="notice"><span>ℹ️</span><span>Pickup fee ${FK.money(FK.CONFIG.fees.pickup)} is added automatically. Total shown: <b id="eTotal">–</b></span></div>
      <p class="err" id="eErr"></p></form>`, { foot: '<button class="btn btn-ghost" data-c>Cancel</button><button class="btn" data-s>Send estimate to customer</button>' });
    const box = FK.$('#partsBox');
    const addRow = (n, c) => {
      const div = document.createElement('div'); div.className = 'parts-row';
      div.innerHTML = `<input placeholder="Part name" value="${FK.esc(n || '')}"><input type="number" min="0" placeholder="Cost ₹" value="${c || ''}"><button type="button" class="btn btn-ghost btn-sm" title="Remove">✕</button>`;
      div.querySelector('button').onclick = () => { div.remove(); calc(); };
      box.appendChild(div);
    };
    const parts = () => FK.$$('.parts-row', box).map(rw => ({ name: rw.children[0].value.trim(), cost: +rw.children[1].value || 0 })).filter(p => p.name);
    const calc = () => { FK.$('#eTotal').textContent = FK.money(parts().reduce((s, p) => s + p.cost, 0) + (+FK.$('#eF').labour.value || 0) + FK.CONFIG.fees.pickup); };
    addRow();
    FK.$('#addPart').onclick = () => addRow();
    FK.$('#eF').addEventListener('input', calc); calc();
    m.el.querySelector('[data-c]').onclick = m.close;
    m.el.querySelector('[data-s]').onclick = () => {
      const f = FK.$('#eF');
      if (f.fault.value.trim().length < 4) return (FK.$('#eErr').textContent = 'Describe the fault.');
      const labour = +f.labour.value;
      if (!(labour >= 0)) return (FK.$('#eErr').textContent = 'Enter labour charge.');
      const j = FK.repair(r.id);
      j.estimate = { fault: f.fault.value.trim(), parts: parts(), labour, days: Math.max(1, +f.days.value || 1), notes: f.notes.value.trim(), at: Date.now() };
      const total = FK.repairBill(j).total;
      FK.setRepairStatus(j, 'Estimate Sent', 'Estimate total ' + FK.money(total));
      FK.setRepairStatus(j, 'Waiting for Approval', '');
      FK.notify(j.customerId, `Estimate ready for ${j.id}: ${FK.money(total)} – please approve`, 'track.html?id=' + j.id);
      m.close(); done('Estimate sent to customer');
    };
  }

  function work(r) {
    const m = FK.modal(`Record repair work · ${r.id}`, `<form id="wF">
      <div class="field"><label>Work done</label><textarea name="notes" required placeholder="What did you repair / replace?"></textarea></div>
      ${r.estimate && r.estimate.parts.length ? `<label class="label">Parts replaced</label><div class="mt">${r.estimate.parts.map(p => `<label class="check"><input type="checkbox" name="parts" value="${FK.esc(p.name)}" checked> ${FK.esc(p.name)} (${FK.money(p.cost)})</label>`).join('')}</div>` : ''}
      <p class="err" id="wErr"></p></form>`, { foot: '<button class="btn" data-s>Send to quality testing</button>' });
    m.el.querySelector('[data-s]').onclick = () => {
      const f = FK.$('#wF');
      if (f.notes.value.trim().length < 4) return (FK.$('#wErr').textContent = 'Describe the work done.');
      const j = FK.repair(r.id);
      j.work = { notes: f.notes.value.trim(), parts: FK.$$('input[name=parts]:checked', f).map(i => i.value), at: Date.now() };
      FK.setRepairStatus(j, 'Quality Testing', 'Repair completed, moving to QC');
      FK.notify(j.customerId, `${j.id} repaired – now in quality testing`, 'track.html?id=' + j.id);
      m.close(); done('Moved to quality testing');
    };
  }

  function qc(r) {
    const m = FK.modal(`Quality test · ${r.id}`, `<p class="muted">All checks must pass before the product is marked ready for delivery.</p>
      <form id="qF">${QC.map(q => `<label class="check"><input type="checkbox" name="c" value="${q}"> ${q}</label>`).join('')}
      <div class="field mt"><label>Test notes</label><input name="notes" placeholder="e.g. Ran full wash cycle for 40 min"></div><p class="err" id="qErr"></p></form>`,
      { foot: '<button class="btn btn-danger btn-outline" data-f>✕ Failed – back to repair</button><button class="btn btn-ok" data-p>✓ Pass QC</button>' });
    m.el.querySelector('[data-p]').onclick = () => {
      const f = FK.$('#qF');
      const checks = FK.$$('input[name=c]:checked', f).map(i => i.value);
      if (checks.length < QC.length) return (FK.$('#qErr').textContent = 'Tick every check to pass QC.');
      const j = FK.repair(r.id);
      j.qc = { checks, notes: f.notes.value.trim(), at: Date.now() };
      FK.setRepairStatus(j, 'Ready for Delivery', 'QC passed' + (j.qc.notes ? ' – ' + j.qc.notes : ''));
      FK.notifyRole('admin', `${j.id} ready for delivery – assign partner`, 'admin.html#repairs');
      FK.notify(j.customerId, `${j.id} passed quality test and is ready for delivery`, 'track.html?id=' + j.id);
      m.close(); done('QC passed – ready for delivery');
    };
    m.el.querySelector('[data-f]').onclick = () => {
      const j = FK.repair(r.id);
      FK.setRepairStatus(j, 'Repair in Progress', 'QC failed: ' + (FK.$('#qF').notes.value.trim() || 'needs more work'));
      m.close(); done('Sent back to repair');
    };
  }

  async function returnNoRepair(r) {
    if (!(await FK.confirm('Return without repair?', 'Confirm the product is reassembled in its original condition and packed for return.', 'Mark ready for return'))) return;
    const j = FK.repair(r.id);
    FK.setRepairStatus(j, 'Ready for Delivery', 'Returned without repair (estimate rejected)');
    FK.notifyRole('admin', `${j.id} ready for return (estimate rejected)`, 'admin.html#repairs');
    done('Marked ready for return');
  }

  window.addEventListener('hashchange', render);
  render();
  FK.onSync = render;
})();
