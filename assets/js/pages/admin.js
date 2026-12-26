(function () {
  const FK = window.FK;
  FK.renderHeader('panel');
  const u = FK.requireRole(['admin'], '#panel');
  if (!u) return;

  const SECTIONS = [
    { key: 'dashboard', label: 'Dashboard', icon: '📊' },
    { key: 'repairs', label: 'Repair Jobs', icon: '🛠️' },
    { key: 'orders', label: 'Orders', icon: '📦' },
    { key: 'products', label: 'Products & Stock', icon: '🏷️' },
    { key: 'users', label: 'Users & Staff', icon: '👥' },
    { key: 'support', label: 'Support Tickets', icon: '💬' },
    { key: 'payments', label: 'Payments', icon: '💳' }
  ];
  const repairFilter = { status: '', q: '' };
  const cur = () => (SECTIONS.some(s => s.key === location.hash.slice(1)) ? location.hash.slice(1) : 'dashboard');
  const name = id => (FK.userById(id) || {}).name || '—';
  const needsAdmin = r => (r.status === 'Booking Confirmed' && !r.pickupPartnerId) || (r.status === 'Ready for Delivery' && !r.deliveryPartnerId) ||
    (['Received at Centre', 'Picked Up', 'Pickup Assigned'].includes(r.status) && !r.technicianId);

  function render() {
    const d = FK.db();
    const sec = cur();
    const counts = {
      repairs: d.repairs.filter(needsAdmin).length,
      orders: d.orders.filter(o => o.status === 'Placed').length,
      support: d.tickets.filter(t => t.status === 'Open').length,
      products: d.products.filter(p => p.stock < 5).length
    };
    FK.$('#panel').innerHTML = FK.panelShell(u, 'Admin', SECTIONS.map(s => ({ ...s, count: counts[s.key] })), sec);
    FK.bindPanelLogout();
    ({ dashboard, repairs, orders, products, users, support, payments })[sec]();
  }
  const pm = () => FK.$('#pm');

  /* ---------------- Dashboard ---------------- */
  function dashboard() {
    const d = FK.db();
    const sales = d.orders.filter(o => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0);
    const repairRev = d.payments.filter(p => p.type === 'repair' && p.status === 'Paid').reduce((s, p) => s + p.amount, 0);
    const active = d.repairs.filter(r => r.status !== 'Delivered');
    const approvals = d.repairs.filter(r => r.status === 'Waiting for Approval' && !r.rejected);
    const lowStock = d.products.filter(p => p.stock < 5);
    const byStatus = FK.REPAIR_STATUSES.map(s => [s, d.repairs.filter(r => r.status === s).length]);
    const maxN = Math.max(1, ...byStatus.map(x => x[1]));
    const todo = d.repairs.filter(needsAdmin);

    pm().innerHTML = `<div class="panel-head"><div><h1>Dashboard</h1><small class="muted">${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</small></div>
      <div class="row"><a class="btn btn-ghost" href="#products" id="addProdQuick">+ Add product</a><a class="btn" href="#repairs">Manage repairs</a></div></div>
      <div class="stat-grid">
        <div class="stat"><span class="ic" style="background:var(--brand-soft)">💰</span><div><b>${FK.money(sales)}</b><small>Product sales</small></div></div>
        <div class="stat"><span class="ic" style="background:var(--ok-soft)">🔧</span><div><b>${FK.money(repairRev)}</b><small>Repair revenue (paid)</small></div></div>
        <div class="stat"><span class="ic" style="background:var(--accent-soft)">🛠️</span><div><b>${active.length}</b><small>Active repair jobs</small></div></div>
        <div class="stat"><span class="ic" style="background:var(--warn-soft)">⏳</span><div><b>${approvals.length}</b><small>Awaiting customer approval</small></div></div>
        <div class="stat"><span class="ic" style="background:var(--bad-soft)">📉</span><div><b>${lowStock.length}</b><small>Low-stock products</small></div></div>
        <div class="stat"><span class="ic" style="background:#eef0f4">👥</span><div><b>${d.users.filter(x => x.role === 'customer').length}</b><small>Customers</small></div></div>
      </div>
      <div class="grid grid-2">
        <div class="card"><div class="card-head"><h3>Needs your action</h3>${FK.badge(todo.length + ' pending')}</div>
          <div class="action-list">${todo.length ? todo.map(r => `<a href="#repairs" data-open="${r.id}"><span><b class="mono">${r.id}</b> · ${FK.cat(r.category).name}<br><small class="muted">${
            r.status === 'Booking Confirmed' ? 'Assign pickup partner' : r.status === 'Ready for Delivery' ? 'Assign return delivery partner' : 'Assign technician'}</small></span>${FK.badge(r.status)}</a>`).join('')
            : '<div class="ai muted">All caught up 🎉</div>'}</div></div>
        <div class="card card-pad"><h3>Repairs by status</h3><div class="bars mt">${byStatus.map(([s, n]) => `<div class="bar-row"><span>${s}</span><span class="track"><i style="width:${(n / maxN) * 100}%"></i></span><b>${n}</b></div>`).join('')}</div></div>
        <div class="card"><div class="card-head"><h3>Recent orders</h3><a class="link" href="#orders">View all</a></div>
          <div class="action-list">${d.orders.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, 5).map(o => `<div class="ai"><span><b class="mono">${o.id}</b><br><small class="muted">${FK.esc(o.name)} · ${FK.fmtDay(o.createdAt)}</small></span><span style="text-align:right"><b>${FK.money(o.total)}</b><br>${FK.badge(o.status)}</span></div>`).join('') || '<div class="ai muted">No orders</div>'}</div></div>
        <div class="card"><div class="card-head"><h3>Low stock</h3><a class="link" href="#products">Manage</a></div>
          <div class="action-list">${lowStock.map(p => `<div class="ai"><span class="row">${FK.thumb(p.cat)} ${FK.esc(p.name)}</span><span class="badge ${p.stock ? 'b-amber' : 'b-red'}">${p.stock} left</span></div>`).join('') || '<div class="ai muted">Stock levels OK</div>'}</div></div>
      </div>`;
    pm().onclick = e => { const a = e.target.closest('[data-open]'); if (a) { setTimeout(() => openRepair(a.dataset.open), 50); } };
  }

  /* ---------------- Repairs ---------------- */
  function repairs() {
    const d = FK.db();
    const q = repairFilter.q.toLowerCase();
    const list = d.repairs.filter(r => (!repairFilter.status || (repairFilter.status === '__action' ? needsAdmin(r) : r.status === repairFilter.status)) &&
      (!q || (r.id + ' ' + name(r.customerId) + ' ' + r.brand + ' ' + FK.cat(r.category).name).toLowerCase().includes(q)))
      .sort((a, b) => b.updatedAt - a.updatedAt);
    pm().innerHTML = `<div class="panel-head"><div><h1>Repair Jobs</h1><small class="muted">Assign pickup, technician and delivery · update status</small></div></div>
      <div class="card"><div class="card-head" style="flex-wrap:wrap">
        <input id="rq" placeholder="Search ID, customer, brand…" value="${FK.esc(repairFilter.q)}" style="max-width:280px">
        <select id="rs" style="max-width:240px"><option value="">All statuses</option><option value="__action" ${repairFilter.status === '__action' ? 'selected' : ''}>⚠ Needs admin action</option>
          ${FK.REPAIR_STATUSES.map(s => `<option ${repairFilter.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Job ID</th><th>Customer</th><th>Device</th><th>Status</th><th>Pickup</th><th>Technician</th><th>Updated</th><th></th></tr></thead><tbody>
      ${list.map(r => `<tr><td class="mono">${r.id}${needsAdmin(r) ? ' <span title="Needs action">⚠️</span>' : ''}</td><td>${FK.esc(name(r.customerId))}<br><small class="muted">${FK.esc(r.pincode)}</small></td>
        <td><span class="row" style="gap:8px;flex-wrap:nowrap">${FK.thumb(r.category)}<span>${FK.cat(r.category).name}<br><small class="muted">${FK.esc(r.brand)}</small></span></span></td>
        <td>${FK.repairBadge(r)}</td><td>${FK.esc(name(r.pickupPartnerId))}</td><td>${FK.esc(name(r.technicianId))}</td><td><small>${FK.ago(r.updatedAt)}</small></td>
        <td><button class="btn btn-sm" data-open="${r.id}">Manage</button></td></tr>`).join('') || '<tr><td colspan="8" class="muted center">No repair jobs match</td></tr>'}
      </tbody></table></div></div>`;
    FK.$('#rq').oninput = e => { repairFilter.q = e.target.value; const pos = e.target.selectionStart; repairs(); const i = FK.$('#rq'); i.focus(); i.setSelectionRange(pos, pos); };
    FK.$('#rs').onchange = e => { repairFilter.status = e.target.value; repairs(); };
    pm().onclick = e => { const b = e.target.closest('[data-open]'); if (b) openRepair(b.dataset.open); };
  }

  function openRepair(id) {
    const r = FK.repair(id); if (!r) return;
    const cu = FK.userById(r.customerId) || {};
    const opts = (role, sel) => FK.staff(role).map(s => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${FK.esc(s.name)}${s.skill ? ' – ' + FK.esc(s.skill) : ''}</option>`).join('');
    const bill = FK.repairBill(r);
    const actions = [];
    if (r.status === 'Booking Confirmed')
      actions.push(`<div class="field"><label>1. Assign pickup partner</label><div class="row"><select id="aPick" style="flex:1">${opts('delivery', r.pickupPartnerId)}</select><button class="btn" data-act="pickup">Assign pickup</button></div></div>`);
    if (r.status !== 'Delivered')
      actions.push(`<div class="field"><label>Technician</label><div class="row"><select id="aTech" style="flex:1"><option value="">— Select —</option>${opts('technician', r.technicianId)}</select><button class="btn btn-ghost" data-act="tech">${r.technicianId ? 'Reassign' : 'Assign'}</button></div></div>`);
    if (r.status === 'Picked Up')
      actions.push(`<button class="btn btn-ghost mb" data-act="received">📥 Mark received at centre</button>`);
    if (r.status === 'Ready for Delivery')
      actions.push(`<div class="field"><label>Assign return delivery partner</label><div class="row"><select id="aDel" style="flex:1">${opts('delivery', r.deliveryPartnerId || r.pickupPartnerId)}</select><button class="btn" data-act="delivery">${r.deliveryPartnerId ? 'Reassign' : 'Assign delivery'}</button></div></div>`);
    actions.push(`<details class="mt"><summary class="label" style="cursor:pointer">Manual status update (override)</summary><div class="row mt"><select id="aStat" style="flex:1">${FK.REPAIR_STATUSES.map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <input id="aNote" placeholder="Note (optional)" style="flex:1"><button class="btn btn-dark" data-act="status">Update</button></div></details>`);

    const m = FK.modal(`${r.id} · ${FK.cat(r.category).name}`, `
      <div class="row between mb">${FK.repairBadge(r)}<small class="muted">Booked ${FK.fmtDate(r.createdAt)}</small></div>
      <div class="grid grid-2">
        <div><h3>Customer & device</h3><dl class="kv">
          <dt>Customer</dt><dd>${FK.esc(cu.name)}</dd><dt>Phone</dt><dd><a class="link" href="tel:${FK.esc(r.phone)}">${FK.esc(r.phone)}</a></dd>
          <dt>Address</dt><dd>${FK.esc(r.address)}, ${FK.esc(r.pincode)}</dd><dt>Pickup slot</dt><dd>${FK.esc(r.date)} · ${FK.esc(r.slot)}</dd>
          <dt>Device</dt><dd>${FK.esc(r.brand)} ${FK.esc(r.model)}</dd><dt>Problem</dt><dd>${FK.esc(r.problem)}</dd>
          ${r.condition ? `<dt>Condition</dt><dd>${FK.esc(r.condition)}</dd>` : ''}
          ${bill ? `<dt>${r.rejected ? 'Payable' : 'Estimate'}</dt><dd>${FK.money(bill.total)}</dd>` : ''}
          ${r.payment ? `<dt>Payment</dt><dd>${FK.esc(r.payment.mode)} ${FK.badge(r.payment.status)}</dd>` : ''}
          <dt>Pickup partner</dt><dd>${FK.esc(name(r.pickupPartnerId))}</dd><dt>Technician</dt><dd>${FK.esc(name(r.technicianId))}</dd><dt>Return partner</dt><dd>${FK.esc(name(r.deliveryPartnerId))}</dd>
        </dl>${(r.photos || []).length || r.conditionPhoto ? `<div class="photo-row">${(r.photos || []).concat(r.conditionPhoto ? [r.conditionPhoto] : []).map(p => `<img src="${p}" alt="">`).join('')}</div>` : ''}</div>
        <div><h3>Actions</h3>${actions.join('')}<hr class="sep"><h3>History</h3>${FK.historyLog(r.history)}</div>
      </div>`, { wide: true, foot: `<a class="btn btn-ghost" href="track.html?id=${r.id}" target="_blank">Open tracking page ↗</a>` });

    m.el.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const j = FK.repair(id);
      const act = b.dataset.act;
      if (act === 'pickup') {
        j.pickupPartnerId = FK.$('#aPick').value;
        FK.setRepairStatus(j, 'Pickup Assigned', 'Partner: ' + name(j.pickupPartnerId));
        FK.notify(j.pickupPartnerId, `New pickup ${j.id} – ${j.date}, ${j.slot}`, 'delivery.html');
        FK.notify(j.customerId, `Pickup partner ${name(j.pickupPartnerId)} assigned for ${j.id}`, 'track.html?id=' + j.id);
      } else if (act === 'tech') {
        const t = FK.$('#aTech').value; if (!t) return FK.toast('Select a technician', 'bad');
        j.technicianId = t; j.history.push({ status: j.status, at: Date.now(), note: 'Technician assigned: ' + name(t), by: u.name }); j.updatedAt = Date.now();
        FK.notify(t, `${j.id} assigned to you (${FK.cat(j.category).name})`, 'technician.html');
      } else if (act === 'received') {
        FK.setRepairStatus(j, 'Received at Centre', 'Marked by admin');
        FK.notify(j.technicianId, `${j.id} reached the centre – ready for inspection`, 'technician.html');
      } else if (act === 'delivery') {
        j.deliveryPartnerId = FK.$('#aDel').value;
        j.history.push({ status: j.status, at: Date.now(), note: 'Return partner: ' + name(j.deliveryPartnerId), by: u.name }); j.updatedAt = Date.now();
        FK.notify(j.deliveryPartnerId, `Return delivery ${j.id} assigned to you`, 'delivery.html');
      } else if (act === 'status') {
        const s = FK.$('#aStat').value;
        if (s === 'Out for Delivery' && !j.otp) j.otp = FK.otp();
        FK.setRepairStatus(j, s, FK.$('#aNote').value.trim() || 'Manual update by admin');
        FK.notify(j.customerId, `${j.id} status: ${s}`, 'track.html?id=' + j.id);
      }
      FK.save(); FK.toast('Updated'); m.close(); render(); openRepair(id);
    });
  }

  /* ---------------- Orders ---------------- */
  function orders() {
    const d = FK.db();
    const list = d.orders.slice().sort((a, b) => b.createdAt - a.createdAt);
    pm().innerHTML = `<div class="panel-head"><div><h1>Orders</h1><small class="muted">Update delivery status · cancellations restock automatically</small></div></div>
      <div class="card table-wrap"><table class="table"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.map(o => `<tr><td class="mono">${o.id}<br><small class="muted" style="font-family:var(--font)">${FK.fmtDay(o.createdAt)}</small></td><td>${FK.esc(o.name)}<br><small class="muted">${FK.esc(o.phone)} · ${FK.esc(o.pincode)}</small></td>
        <td>${o.items.map(i => FK.esc(i.name) + ' ×' + i.qty).join('<br>')}</td><td><b>${FK.money(o.total)}</b></td>
        <td>${o.payment.method}<br>${FK.badge(o.payment.status)}</td>
        <td>${o.status === 'Cancelled' ? FK.badge('Cancelled') : `<select data-ord="${o.id}">${FK.ORDER_STATUSES.concat('Cancelled').map(s => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select>`}</td>
        <td><a class="btn btn-sm btn-ghost" href="track.html?id=${o.id}" target="_blank">View</a></td></tr>`).join('') || '<tr><td colspan="7" class="center muted">No orders yet</td></tr>'}
      </tbody></table></div>`;
    pm().onchange = async e => {
      const s = e.target.closest('[data-ord]'); if (!s) return;
      const o = FK.order(s.dataset.ord), val = s.value;
      if (val === 'Cancelled' && !(await FK.confirm('Cancel order ' + o.id + '?', 'Stock will be added back.', 'Cancel order', true))) { s.value = o.status; return; }
      o.status = val;
      o.history.push({ status: val, at: Date.now(), note: 'Updated by admin', by: u.name });
      if (val === 'Cancelled') { o.items.forEach(i => { const p = FK.product(i.pid); if (p) p.stock += i.qty; }); if (o.payment.status === 'Paid') o.payment.status = 'Refund initiated'; }
      if (val === 'Delivered' && o.payment.method === 'COD' && o.payment.status === 'Pending') { o.payment.status = 'Paid'; FK.addPayment('order', o.id, o.total, 'COD', 'Paid'); }
      FK.save();
      FK.notify(o.customerId, `Order ${o.id} is now ${val}`, 'track.html?id=' + o.id);
      FK.toast(o.id + ' → ' + val); render();
    };
  }

  /* ---------------- Products ---------------- */
  function products() {
    const d = FK.db();
    pm().innerHTML = `<div class="panel-head"><div><h1>Products & Stock</h1><small class="muted">${d.products.length} products</small></div><button class="btn" id="addP">+ Add product</button></div>
      <div class="card table-wrap"><table class="table"><thead><tr><th></th><th>Product</th><th>Category</th><th>Price</th><th>MRP</th><th>Stock</th><th>Featured</th><th></th></tr></thead><tbody>
      ${d.products.map(p => `<tr><td>${FK.thumb(p.cat)}</td><td><b>${FK.esc(p.name)}</b><br><small class="muted">${p.id} · ${FK.esc(p.brand)}</small></td><td>${FK.cat(p.cat).name}</td>
        <td>${FK.money(p.price)}</td><td><s class="muted">${FK.money(p.mrp)}</s></td>
        <td><div class="row" style="gap:6px;flex-wrap:nowrap"><input type="number" min="0" value="${p.stock}" data-stock="${p.id}" style="width:80px;padding:6px 8px">${p.stock < 5 ? `<span class="badge ${p.stock ? 'b-amber' : 'b-red'}">${p.stock ? 'Low' : 'Out'}</span>` : ''}</div></td>
        <td>${p.featured ? '⭐' : ''}</td>
        <td><div class="row" style="flex-wrap:nowrap;gap:6px"><button class="btn btn-sm btn-ghost" data-edit="${p.id}">Edit</button><button class="btn btn-sm btn-ghost" data-del="${p.id}" title="Delete">🗑</button></div></td></tr>`).join('')}
      </tbody></table></div>`;
    FK.$('#addP').onclick = () => productForm(null);
    pm().onclick = async e => {
      const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
      if (ed) productForm(FK.product(ed.dataset.edit));
      if (del) {
        const p = FK.product(del.dataset.del);
        if (await FK.confirm('Delete product?', `Remove <b>${FK.esc(p.name)}</b> from the store?`, 'Delete', true)) {
          FK.db().products = FK.db().products.filter(x => x.id !== p.id); FK.save(); FK.toast('Product deleted'); render();
        }
      }
    };
    pm().onchange = e => {
      const s = e.target.closest('[data-stock]'); if (!s) return;
      const p = FK.product(s.dataset.stock); p.stock = Math.max(0, parseInt(s.value, 10) || 0); FK.save(); FK.toast('Stock updated: ' + p.stock); render();
    };
  }
  function productForm(p) {
    const isNew = !p;
    p = p || { name: '', cat: FK.CATEGORIES[0].id, brand: '', price: '', mrp: '', stock: 10, rating: 4.2, warranty: '1 year', returnDays: 7, specs: {}, desc: '', featured: false };
    const m = FK.modal(isNew ? 'Add product' : 'Edit product', `<form id="pF" class="form-grid">
      <div class="field full"><label>Product name</label><input name="name" required value="${FK.esc(p.name)}"></div>
      <div class="field"><label>Category</label><select name="cat">${FK.CATEGORIES.map(c => `<option value="${c.id}" ${c.id === p.cat ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('')}</select></div>
      <div class="field"><label>Brand</label><input name="brand" required value="${FK.esc(p.brand)}"></div>
      <div class="field"><label>Selling price (₹)</label><input name="price" type="number" min="1" required value="${p.price}"></div>
      <div class="field"><label>MRP (₹)</label><input name="mrp" type="number" min="1" required value="${p.mrp}"></div>
      <div class="field"><label>Stock</label><input name="stock" type="number" min="0" value="${p.stock}"></div>
      <div class="field"><label>Rating (1–5)</label><input name="rating" type="number" min="1" max="5" step="0.1" value="${p.rating}"></div>
      <div class="field"><label>Warranty</label><input name="warranty" value="${FK.esc(p.warranty)}"></div>
      <div class="field"><label>Return window (days)</label><input name="returnDays" type="number" min="0" value="${p.returnDays}"></div>
      <div class="field full"><label>Specifications</label><textarea name="specs" placeholder="One per line, e.g.  Power: 750 W">${Object.entries(p.specs || {}).map(([k, v]) => k + ': ' + v).join('\n')}</textarea></div>
      <div class="field full"><label>Description</label><textarea name="desc" style="min-height:70px">${FK.esc(p.desc)}</textarea></div>
      <label class="check full"><input type="checkbox" name="featured" ${p.featured ? 'checked' : ''}> Show on home page (featured)</label>
      <p class="err full" id="pErr"></p></form>`,
      { foot: `<button class="btn btn-ghost" data-c>Cancel</button><button class="btn" data-s>${isNew ? 'Add product' : 'Save changes'}</button>` });
    m.el.querySelector('[data-c]').onclick = m.close;
    m.el.querySelector('[data-s]').onclick = () => {
      const f = FK.$('#pF'), v = Object.fromEntries(new FormData(f));
      const err = FK.$('#pErr');
      if (!v.name.trim() || !v.brand.trim()) return (err.textContent = 'Name and brand are required.');
      if (+v.price <= 0 || +v.mrp <= 0) return (err.textContent = 'Enter valid prices.');
      if (+v.price > +v.mrp) return (err.textContent = 'Selling price cannot be more than MRP.');
      const specs = {};
      v.specs.split('\n').forEach(l => { const i = l.indexOf(':'); if (i > 0) specs[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
      const data = { name: v.name.trim(), cat: v.cat, brand: v.brand.trim(), price: +v.price, mrp: +v.mrp, stock: Math.max(0, +v.stock || 0),
        rating: Math.min(5, Math.max(1, +v.rating || 4)), warranty: v.warranty.trim(), returnDays: +v.returnDays || 0, specs, desc: v.desc.trim(), featured: !!v.featured };
      if (isNew) FK.db().products.unshift(Object.assign({ id: FK.nextId('product') }, data));
      else Object.assign(FK.product(p.id), data);
      FK.save(); m.close(); FK.toast(isNew ? 'Product added' : 'Product updated'); render();
    };
  }

  /* ---------------- Users ---------------- */
  function users() {
    const d = FK.db();
    const order = { admin: 0, technician: 1, delivery: 2, customer: 3 };
    const list = d.users.slice().sort((a, b) => order[a.role] - order[b.role]);
    pm().innerHTML = `<div class="panel-head"><div><h1>Users & Staff</h1><small class="muted">Role-based access: each person sees only what their job needs</small></div><button class="btn" id="addS">+ Add staff member</button></div>
      <div class="card table-wrap"><table class="table"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Workload</th><th></th></tr></thead><tbody>
      ${list.map(x => {
        const load = x.role === 'technician' ? d.repairs.filter(r => r.technicianId === x.id && r.status !== 'Delivered').length + ' active jobs'
          : x.role === 'delivery' ? d.repairs.filter(r => (r.pickupPartnerId === x.id && ['Pickup Assigned', 'Picked Up'].includes(r.status)) || (r.deliveryPartnerId === x.id && ['Ready for Delivery', 'Out for Delivery'].includes(r.status))).length + ' open tasks'
          : x.role === 'customer' ? d.orders.filter(o => o.customerId === x.id).length + ' orders · ' + d.repairs.filter(r => r.customerId === x.id).length + ' repairs' : '—';
        return `<tr><td><b>${FK.esc(x.name)}</b>${x.skill ? `<br><small class="muted">${FK.esc(x.skill)}</small>` : ''}</td><td>${FK.esc(x.email)}</td><td>${FK.esc(x.phone || '')}</td>
        <td>${FK.badge(x.role)}</td><td><small>${load}</small></td><td>${x.role !== 'customer' && x.id !== u.id ? `<button class="btn btn-sm btn-ghost" data-rm="${x.id}">Remove</button>` : ''}</td></tr>`;
      }).join('')}</tbody></table></div>`;
    FK.$('#addS').onclick = () => {
      const m = FK.modal('Add staff member', `<form id="sF">
        <div class="field"><label>Full name</label><input name="name" required></div>
        <div class="field"><label>Email (login)</label><input name="email" type="email" required></div>
        <div class="field"><label>Phone</label><input name="phone" maxlength="10"></div>
        <div class="field"><label>Role</label><select name="role"><option value="technician">Technician</option><option value="delivery">Delivery partner</option><option value="admin">Admin</option></select></div>
        <div class="field"><label>Skill / note</label><input name="skill" placeholder="e.g. Mixer & Wet Grinder"></div>
        <div class="field"><label>Temporary password</label><input name="password" value="welcome123"></div><p class="err" id="sErr"></p></form>`,
        { foot: '<button class="btn" data-s>Add</button>' });
      m.el.querySelector('[data-s]').onclick = () => {
        const v = Object.fromEntries(new FormData(FK.$('#sF')));
        if (!v.name.trim() || !/^\S+@\S+\.\S+$/.test(v.email)) return (FK.$('#sErr').textContent = 'Enter a name and valid email.');
        if (v.password.length < 6) return (FK.$('#sErr').textContent = 'Password must be at least 6 characters.');
        try { const n = FK.register(v); n.skill = v.skill; FK.save(); m.close(); FK.toast('Staff added – login: ' + n.email); render(); }
        catch (ex) { FK.$('#sErr').textContent = ex.message; }
      };
    };
    pm().onclick = async e => {
      const b = e.target.closest('[data-rm]'); if (!b) return;
      const x = FK.userById(b.dataset.rm);
      if (await FK.confirm('Remove ' + FK.esc(x.name) + '?', 'They will no longer be able to log in. Assigned jobs keep their name in history.', 'Remove', true)) {
        FK.db().users = FK.db().users.filter(y => y.id !== x.id); FK.save(); render();
      }
    };
  }

  /* ---------------- Support ---------------- */
  function support() {
    const d = FK.db();
    const list = d.tickets.slice().sort((a, b) => (a.status === 'Open' ? -1 : 1) - (b.status === 'Open' ? -1 : 1) || b.createdAt - a.createdAt);
    pm().innerHTML = `<div class="panel-head"><div><h1>Support Tickets</h1><small class="muted">Delays, cancellations, refunds and complaints</small></div></div>
      <div class="stack">${list.map(t => `<div class="card card-pad"><div class="row between"><div><b>${FK.esc(t.subject)}</b> ${FK.badge(t.status)}<br>
        <small class="muted">${t.id} · ${FK.esc(name(t.customerId))} · ${FK.fmtDate(t.createdAt)}${t.refId ? ` · <a class="link" target="_blank" href="track.html?id=${t.refId}">${t.refId}</a>` : ''}</small></div></div>
        <p class="mt">${FK.esc(t.message)}</p>
        <div class="row"><input data-reply="${t.id}" placeholder="Write a reply to the customer…" value="${FK.esc(t.reply)}" style="flex:1">
        <button class="btn btn-sm" data-send="${t.id}">${t.status === 'Open' ? 'Reply & resolve' : 'Update reply'}</button></div></div>`).join('')
        || `<div class="card">${FK.emptyState('💬', 'No tickets', 'Customer support requests will appear here.')}</div>`}</div>`;
    pm().onclick = e => {
      const b = e.target.closest('[data-send]'); if (!b) return;
      const t = FK.db().tickets.find(x => x.id === b.dataset.send);
      const reply = FK.$(`[data-reply="${t.id}"]`).value.trim();
      if (!reply) return FK.toast('Write a reply first', 'bad');
      t.reply = reply; t.status = 'Resolved'; FK.save();
      FK.notify(t.customerId, `Support replied to ${t.id}`, 'account.html#support');
      FK.toast('Reply sent'); render();
    };
  }

  /* ---------------- Payments ---------------- */
  function payments() {
    const d = FK.db();
    const list = d.payments.slice().sort((a, b) => b.at - a.at);
    const pendingRepair = d.repairs.filter(r => r.payment && r.payment.status === 'Pending');
    const pendingCOD = d.orders.filter(o => o.payment.method === 'COD' && o.payment.status === 'Pending');
    pm().innerHTML = `<div class="panel-head"><div><h1>Payments</h1><small class="muted">Revenue ≠ profit – remember technician, rent, transport and gateway costs</small></div></div>
      <div class="stat-grid">
        <div class="stat"><span class="ic" style="background:var(--ok-soft)">✅</span><div><b>${FK.money(list.filter(p => p.status === 'Paid').reduce((s, p) => s + p.amount, 0))}</b><small>Collected</small></div></div>
        <div class="stat"><span class="ic" style="background:var(--warn-soft)">⏳</span><div><b>${FK.money(pendingRepair.reduce((s, r) => s + r.payment.amount, 0) + pendingCOD.reduce((s, o) => s + o.total, 0))}</b><small>To collect on delivery</small></div></div>
      </div>
      <div class="card table-wrap"><table class="table"><thead><tr><th>Payment ID</th><th>Type</th><th>Reference</th><th>Method</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead><tbody>
      ${list.map(p => `<tr><td class="mono">${p.id}</td><td>${p.type}</td><td><a class="link" target="_blank" href="track.html?id=${p.refId}">${p.refId}</a></td><td>${FK.esc(p.method)}</td><td><b>${FK.money(p.amount)}</b></td><td>${FK.badge(p.status)}</td><td>${FK.fmtDate(p.at)}</td></tr>`).join('') || '<tr><td colspan="7" class="center muted">No payments yet</td></tr>'}
      </tbody></table></div>`;
    pm().onclick = null;
  }

  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
  render();
  FK.onSync = render;
})();
