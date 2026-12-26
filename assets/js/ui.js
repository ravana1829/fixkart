/* =========================================================
   FixKart – Shared UI (header, footer, toast, modal, cards)
   ========================================================= */
(function () {
  'use strict';
  const FK = window.FK;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  FK.$ = $; FK.$$ = $$;

  /* ---------- Header ---------- */
  FK.renderHeader = function (active) {
    FK._active = active;
    const el = $('#header'); if (!el) return;
    const u = FK.user();
    const count = FK.cartCount();
    const notes = u ? FK.db().notifications.filter(n => n.userId === u.id).sort((a, b) => b.at - a.at) : [];
    const unread = notes.filter(n => !n.read).length;
    const link = (href, key, label) => `<a href="${href}" class="${active === key ? 'active' : ''}">${label}</a>`;
    const initials = u ? u.name.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase() : '';
    const panel = u && u.role !== 'customer' ? FK.homeFor(u.role) : null;

    el.innerHTML = `
    <div class="topbar"><div class="container">
      <span>🚚 Doorstep repair pickup in <b>${FK.CONFIG.city}</b> · Free delivery above ${FK.money(FK.CONFIG.fees.freeAbove)}</span>
      <span class="hide-sm">Support: <b>${FK.CONFIG.support}</b> · ${FK.CONFIG.email}</span>
    </div></div>
    <header class="nav"><div class="container nav-in">
      <a class="logo" href="index.html"><span class="logo-mark">FK</span><span><b>Fix<span>Kart</span></b><small>BUY • REPAIR • RELY</small></span></a>
      <form class="nav-search" action="shop.html"><input name="q" placeholder="Search mixer, grinder, stove, cooker…" aria-label="Search products"></form>
      <nav class="nav-links" id="navLinks">
        ${link('index.html', 'home', 'Home')}
        ${link('shop.html', 'shop', 'Shop')}
        ${link('repair.html', 'repair', 'Book Repair')}
        ${link('track.html', 'track', 'Track')}
        ${panel ? link(panel, 'panel', 'My Panel') : ''}
      </nav>
      <div class="nav-actions">
        ${u ? `<details class="dd" id="notifDD"><summary class="icon-btn" title="Notifications">🔔${unread ? `<span class="count">${unread}</span>` : ''}</summary>
          <div class="dd-menu notif-menu"><div class="dd-head"><b>Notifications</b></div>
          ${notes.length ? notes.slice(0, 15).map(n => `<a class="notif ${n.read ? '' : 'unread'}" href="${FK.esc(n.link || '#')}">${FK.esc(n.text)}<time>${FK.ago(n.at)}</time></a>`).join('') : '<div class="muted" style="padding:12px">No notifications yet</div>'}
          </div></details>` : ''}
        <a class="icon-btn" href="cart.html" title="Cart">🛒${count ? `<span class="count">${count}</span>` : ''}</a>
        ${u ? `<details class="dd"><summary class="user-chip"><span class="avatar">${initials}</span><span class="nm">${FK.esc(u.name.split(' ')[0])}</span> ▾</summary>
            <div class="dd-menu"><div class="dd-head"><b>${FK.esc(u.name)}</b><small class="muted">${FK.esc(u.email)} · ${u.role}</small></div>
            ${u.role === 'customer' ? `<a href="account.html">👤 My account</a><a href="account.html#orders">📦 My orders</a><a href="account.html#repairs">🛠️ My repairs</a><a href="account.html#support">💬 Support</a>` : `<a href="${panel}">🧭 Open my panel</a>`}
            <button id="logoutBtn">↩ Logout</button></div></details>`
          : `<a class="btn btn-sm" href="login.html">Login</a>`}
        <button class="icon-btn burger" id="burger" aria-label="Menu">☰</button>
      </div>
    </div></header>`;

    const lo = $('#logoutBtn');
    if (lo) lo.onclick = () => { FK.logout(); location.href = 'index.html'; };
    $('#burger').onclick = () => $('#navLinks').classList.toggle('open');
    const nd = $('#notifDD');
    if (nd) nd.addEventListener('toggle', () => {
      if (nd.open && unread) { notes.forEach(n => (n.read = true)); FK.save(); setTimeout(() => { const c = nd.querySelector('.count'); if (c) c.remove(); }, 400); }
    });
  };

  /* ---------- Footer ---------- */
  FK.renderFooter = function () {
    const el = $('#footer'); if (!el) return;
    el.innerHTML = `<footer class="footer"><div class="container">
      <div class="cols">
        <div><a class="logo" href="index.html"><span class="logo-mark">FK</span><span><b>Fix<span style="color:var(--accent)">Kart</span></b><small>BUY • REPAIR • RELY</small></span></a>
          <p class="mt">Kitchen appliance repair service: mixer, grinder, induction, gas stove & pressure cooker.<br><span class="ta">உங்கள் சமையலறை உபகரணங்களை நாங்கள் repair செய்கிறோம்.</span></p></div>
        <div><h4>Shop</h4>${FK.CATEGORIES.map(c => `<a href="shop.html?cat=${c.id}">${c.name}</a>`).join('')}</div>
        <div><h4>Repair</h4><a href="repair.html">Book a repair</a><a href="track.html">Track repair / order</a><a href="index.html#how">How it works</a><a href="index.html#policies">Policies</a></div>
        <div><h4>Team login</h4><a href="login.html?as=admin">Admin panel</a><a href="login.html?as=technician">Technician panel</a><a href="login.html?as=delivery">Delivery partner</a></div>
      </div>
      <div class="bottom"><span>© ${new Date().getFullYear()} FixKart (working name) · Demo build – data stored in your browser</span>
        <button class="linkbtn" id="resetDemo">Reset demo data</button></div>
    </div></footer>`;
    $('#resetDemo').onclick = () => {
      if (confirm('Reset all demo data (products, orders, repairs, logins)?')) { FK.reset(); location.href = 'index.html'; }
    };
  };

  /* ---------- Toast ---------- */
  FK.toast = function (msg, type) {
    let wrap = $('.toast-wrap');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; document.body.appendChild(wrap); }
    const t = document.createElement('div');
    t.className = 'toast ' + (type || 'ok'); t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = '.3s'; setTimeout(() => t.remove(), 300); }, 2800);
  };

  /* ---------- Modal ---------- */
  FK.modal = function (title, body, opts) {
    opts = opts || {};
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = `<div class="modal ${opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true">
      <div class="modal-head"><h3>${title}</h3><button class="x" aria-label="Close">✕</button></div>
      <div class="modal-body">${body}</div>${opts.foot ? `<div class="modal-foot">${opts.foot}</div>` : ''}</div>`;
    document.body.appendChild(back);
    document.body.style.overflow = 'hidden';
    const close = () => { back.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', esc); if (opts.onClose) opts.onClose(); };
    const esc = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    back.addEventListener('mousedown', e => { if (e.target === back) close(); });
    back.querySelector('.x').onclick = close;
    return { el: back.querySelector('.modal'), close };
  };
  FK.confirm = function (title, text, okLabel, danger) {
    return new Promise(res => {
      let done = false;
      const m = FK.modal(title, `<p>${text}</p>`, {
        foot: `<button class="btn btn-ghost" data-no>Cancel</button><button class="btn ${danger ? 'btn-danger' : ''}" data-yes>${okLabel || 'Confirm'}</button>`,
        onClose: () => { if (!done) res(false); }
      });
      m.el.querySelector('[data-no]').onclick = () => m.close();
      m.el.querySelector('[data-yes]').onclick = () => { done = true; m.close(); res(true); };
    });
  };
  /* Simulated payment gateway */
  FK.payFlow = function (amount, method) {
    return new Promise(res => {
      const m = FK.modal('Secure payment', `<div class="center"><div class="spinner"></div>
        <h3>Processing ${FK.money(amount)} via ${FK.esc(method)}…</h3>
        <p class="muted">Demo gateway – no real money is charged. Card PIN / CVV / UPI PIN are never stored by FixKart.</p></div>`);
      setTimeout(() => { m.close(); res({ ok: true, ref: 'TXN' + Date.now().toString().slice(-8) }); }, 1400);
    });
  };

  /* ---------- Small components ---------- */
  FK.badge = function (status) {
    const s = String(status);
    let c = '';
    if (/Delivered|Paid|Resolved|Passed/.test(s)) c = 'b-green';
    else if (/Waiting|Estimate|Pending|Open/.test(s)) c = 'b-amber';
    else if (/Cancel|Reject|Fail/.test(s)) c = 'b-red';
    else if (/Booking Confirmed|Placed/.test(s)) c = 'b-orange';
    else if (/admin|technician|delivery|customer/.test(s)) c = 'b-gray';
    return `<span class="badge ${c}">${FK.esc(s)}</span>`;
  };
  FK.repairBadge = job => job.rejected && job.status !== 'Delivered' ? FK.badge('Estimate Rejected') + ' ' + FK.badge(job.status) : FK.badge(job.status);
  FK.stars = r => '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r));
  FK.grad = cat => { const c = FK.cat(cat); return `--g1:${c.color[0]};--g2:${c.color[1]}`; };
  /* Product picture for a category (falls back to the emoji if no image) */
  FK.img = cat => { const c = FK.cat(cat); return c.img ? `<img class="cimg" src="${c.img}" alt="${FK.esc(c.name)}" loading="lazy">` : c.icon; };
  FK.thumb = cat => `<span class="thumb" style="${FK.grad(cat)}">${FK.img(cat)}</span>`;
  FK.productCard = function (p) {
    const c = FK.cat(p.cat);
    const off = Math.round((1 - p.price / p.mrp) * 100);
    return `<article class="pcard">
      <a href="product.html?id=${p.id}" class="pimg" style="${FK.grad(p.cat)}"><span>${FK.img(p.cat)}</span>
        ${off > 0 ? `<em class="off">${off}% off</em>` : ''}${p.stock <= 0 ? '<em class="oos">Out of stock</em>' : ''}</a>
      <div class="pbody">
        <small class="muted">${FK.esc(p.brand)} · ${c.name}</small>
        <a href="product.html?id=${p.id}" class="pname">${FK.esc(p.name)}</a>
        <div class="rating">${FK.stars(p.rating)} <small>${p.rating}</small></div>
        <div class="price"><b>${FK.money(p.price)}</b>${p.mrp > p.price ? `<s>${FK.money(p.mrp)}</s>` : ''}</div>
        <button class="btn btn-sm btn-block" data-add="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>${p.stock <= 0 ? 'Out of stock' : 'Add to cart'}</button>
      </div></article>`;
  };
  FK.emptyState = (icon, title, text, action) =>
    `<div class="empty"><div class="ic">${icon}</div><h3>${title}</h3><p>${text}</p>${action || ''}</div>`;

  /* Repair timeline (12 statuses) */
  FK.repairTimeline = function (job) {
    const idx = FK.REPAIR_STATUSES.indexOf(job.status);
    const firstAt = {};
    job.history.forEach(h => { if (!firstAt[h.status]) firstAt[h.status] = h.at; });
    return `<ol class="timeline">${FK.REPAIR_STATUSES.map((s, i) => {
      const cls = i < idx || job.status === 'Delivered' ? 'done' : i === idx ? 'current' : 'pending';
      return `<li class="${cls}"><span class="dot">${cls === 'done' ? '✓' : i + 1}</span>
        <b>${s}</b><small>${FK.REPAIR_STATUS_TA[s]}${firstAt[s] ? ' · ' + FK.fmtDate(firstAt[s]) : ''}</small></li>`;
    }).join('')}</ol>`;
  };
  FK.progressPct = job => Math.round(((FK.REPAIR_STATUSES.indexOf(job.status) + 1) / FK.REPAIR_STATUSES.length) * 100);
  FK.historyLog = list => `<div class="log">${list.slice().reverse().map(h =>
    `<div><b>${FK.esc(h.status)}</b>${h.note ? ' – ' + FK.esc(h.note) : ''}<time>${FK.fmtDate(h.at)} · by ${FK.esc(h.by)}</time></div>`).join('')}</div>`;
  FK.estimateTable = function (job) {
    const b = FK.repairBill(job); if (!b || !job.estimate) return '';
    const e = job.estimate;
    return `<table class="spec-table">
      ${e.parts.map(p => `<tr><td>${FK.esc(p.name)}</td><td style="text-align:right">${FK.money(p.cost)}</td></tr>`).join('')}
      <tr><td>Labour charge</td><td style="text-align:right">${FK.money(e.labour)}</td></tr>
      <tr><td>Pickup & return delivery</td><td style="text-align:right">${FK.money(FK.CONFIG.fees.pickup)}</td></tr>
      <tr><td>Inspection fee <small>(waived on approval)</small></td><td style="text-align:right"><s>${FK.money(FK.CONFIG.fees.inspection)}</s> ₹0</td></tr>
      <tr><td><b>Total payable</b></td><td style="text-align:right"><b>${FK.money(b.parts + b.labour + b.pickup)}</b></td></tr></table>`;
  };
  FK.invoiceHtml = function (job) {
    const cu = FK.userById(job.customerId) || {};
    const b = FK.repairBill(job);
    const rows = job.rejected
      ? [['Inspection / diagnosis fee', b.inspection]]
      : [...job.estimate.parts.map(p => [p.name, p.cost]), ['Labour charge', job.estimate.labour], ['Pickup & return delivery', b.pickup]];
    return `<div class="invoice">
      <div class="row between"><div class="logo"><span class="logo-mark">FK</span><span><b>FixKart</b><small>BUY • REPAIR • RELY</small></span></div>
      <div style="text-align:right"><b>Repair Invoice</b><br><small class="muted">${job.id}<br>${FK.fmtDay(job.updatedAt)}</small></div></div>
      <hr class="sep"><div class="grid grid-2"><div><small class="muted">Billed to</small><br><b>${FK.esc(cu.name)}</b><br>${FK.esc(job.address)}, ${FK.esc(job.pincode)}<br>${FK.esc(job.phone || cu.phone)}</div>
      <div><small class="muted">Device</small><br><b>${FK.esc(FK.cat(job.category).name)}</b><br>${FK.esc(job.brand)} ${FK.esc(job.model)}<br>${job.estimate ? 'Fault: ' + FK.esc(job.estimate.fault) : ''}</div></div>
      <table><thead><tr><th>Description</th><th>Amount</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td>${FK.esc(r[0])}</td><td>${FK.money(r[1])}</td></tr>`).join('')}
      <tr><th>Total (incl. taxes)</th><th>${FK.money(b.total)}</th></tr></tbody></table>
      <p><small class="muted">Payment: ${job.payment ? FK.esc(job.payment.mode) + ' – ' + FK.esc(job.payment.status) + (job.payment.ref ? ' (' + FK.esc(job.payment.ref) + ')' : '') : '–'}.
      ${job.work ? 'Work done: ' + FK.esc(job.work.notes) + '.' : ''} 90-day service warranty on replaced parts and labour.</small></p></div>`;
  };

  /* ---------- Panel shell (admin / technician / delivery) ---------- */
  FK.panelShell = function (u, title, items, active) {
    const initials = u.name.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase();
    return `<div class="panel-layout">
      <aside class="sidebar">
        <div class="side-user"><span class="avatar">${initials}</span><div><b>${FK.esc(u.name)}</b><small>${u.role} panel</small></div></div>
        <div class="side-title">${title}</div>
        ${items.map(i => `<a href="#${i.key}" class="${i.key === active ? 'active' : ''}">${i.icon} ${i.label}${i.count ? `<span class="pill">${i.count}</span>` : ''}</a>`).join('')}
        <div class="side-title">More</div>
        <a href="index.html">🌐 View website</a>
        <button id="sideLogout">↩ Logout</button>
      </aside>
      <section class="panel-main" id="pm"></section></div>`;
  };
  FK.bindPanelLogout = function () {
    const b = $('#sideLogout');
    if (b) b.onclick = () => { FK.logout(); location.href = 'login.html'; };
  };

  /* ---------- Access guard ---------- */
  FK.requireRole = function (roles, mountSel) {
    const u = FK.user();
    if (!u) { location.replace('login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search + location.hash)); return null; }
    if (roles && !roles.includes(u.role)) {
      const m = $(mountSel || 'main');
      if (m) m.innerHTML = `<div class="container section">${FK.emptyState('🔒', 'This page is for ' + roles.join(' / ') + ' accounts',
        'You are logged in as <b>' + FK.esc(u.name) + '</b> (' + u.role + ').',
        `<div class="row" style="justify-content:center"><a class="btn" href="${FK.homeFor(u.role)}">Go to my page</a><button class="btn btn-ghost" onclick="FK.logout();location.reload()">Logout & switch</button></div>`)}</div>`;
      return null;
    }
    return u;
  };

  /* ---------- Image helper: compress photo to small JPEG data URL ---------- */
  FK.readPhoto = function (file, max) {
    max = max || 520;
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onerror = rej;
      r.onload = () => {
        const img = new Image();
        img.onload = () => {
          const s = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', 0.6));
        };
        img.onerror = rej;
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  };

  /* ---------- Global listeners ---------- */
  document.addEventListener('click', e => {
    const add = e.target.closest('[data-add]');
    if (add) {
      e.preventDefault();
      if (FK.addToCart(add.dataset.add, 1)) { FK.toast('Added to cart'); FK.renderHeader(FK._active); }
      else FK.toast('Not enough stock available', 'bad');
    }
    // close open dropdowns when clicking elsewhere
    $$('details.dd[open]').forEach(d => { if (!d.contains(e.target)) d.removeAttribute('open'); });
  });
  // keep tabs in sync (e.g. admin in one tab, customer in another)
  window.addEventListener('storage', e => {
    if (e.key === FK.KEYS.DB_KEY) { FK._invalidate(); if (typeof FK.onSync === 'function') FK.onSync(); }
    if (e.key === FK.KEYS.DB_KEY || e.key === FK.KEYS.CART_KEY) FK.renderHeader(FK._active);
  });
})();
