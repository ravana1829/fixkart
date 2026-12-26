(function () {
  const FK = window.FK;
  FK.renderHeader('login');
  const main = FK.$('#loginMain');
  const next = FK.qs('next');
  const as = FK.qs('as');
  const demo = [
    { role: 'customer', label: '👤 Customer', email: 'customer@fixkart.in', pw: 'cust123' },
    { role: 'admin', label: '🧭 Admin', email: 'admin@fixkart.in', pw: 'admin123' },
    { role: 'technician', label: '🔧 Technician', email: 'tech@fixkart.in', pw: 'tech123' },
    { role: 'delivery', label: '🚚 Delivery partner', email: 'delivery@fixkart.in', pw: 'del123' }
  ];
  const pre = demo.find(d => d.role === as);

  main.innerHTML = `<div class="auth-wrap">
    <div class="auth-side">
      <a class="logo" href="index.html"><span class="logo-mark" style="background:#fff;color:var(--brand)">FK</span><span><b style="color:#fff">FixKart</b><small style="color:#c7d2fe">BUY • REPAIR • RELY</small></span></a>
      <h1 style="margin-top:40px;font-size:2.4rem">Welcome back 👋</h1>
      <p style="opacity:.85;font-size:1.05rem">One login for customers, admins, technicians and delivery partners.</p>
      <ul><li>🛒 Buy kitchen appliances with warranty</li><li>🛠️ Book doorstep repairs & approve estimates</li><li>📍 Track every step live</li><li>🔐 OTP-secured handover</li></ul>
    </div>
    <div class="auth-form"><div class="card card-pad">
      <div class="tabs"><button class="tab active" data-t="login">Login</button><button class="tab" data-t="register">Create account</button></div>
      <form id="loginF">
        <div class="field"><label>Email</label><input name="email" type="email" required value="${pre ? pre.email : ''}" autocomplete="username"></div>
        <div class="field"><label>Password</label><input name="password" type="password" required value="${pre ? pre.pw : ''}" autocomplete="current-password"></div>
        <p class="err" id="lErr"></p>
        <button class="btn btn-block btn-lg">Login</button>
        <hr class="sep"><p class="label">Demo accounts (click to fill)</p>
        <div class="demo-acc">${demo.map(d => `<button type="button" data-e="${d.email}" data-p="${d.pw}">${d.label}<small>${d.email}</small></button>`).join('')}</div>
        <p class="mt"><small class="muted">Tip: open admin in one tab and customer in another – each tab keeps its own login.</small></p>
      </form>
      <form id="regF" class="hide">
        <div class="field"><label>Full name</label><input name="name" required></div>
        <div class="field"><label>Email</label><input name="email" type="email" required></div>
        <div class="field"><label>Mobile number</label><input name="phone" maxlength="10" required></div>
        <div class="field"><label>Password</label><input name="password" type="password" minlength="6" required><span class="hint">At least 6 characters</span></div>
        <p class="err" id="rErr"></p>
        <button class="btn btn-accent btn-block btn-lg">Create account</button>
      </form>
    </div></div></div>`;

  const go = u => {
    const home = u.role === 'customer' ? 'index.html' : FK.homeFor(u.role);
    if (!next) { location.href = home; return; }
    const staffPage = /^(admin|technician|delivery)\.html/.test(next);
    const ok = u.role === 'customer' ? !staffPage : next.startsWith(FK.homeFor(u.role)) || next.startsWith('track.html');
    location.href = ok ? next : home;
  };

  FK.$$('.tab').forEach(t => t.onclick = () => {
    FK.$$('.tab').forEach(x => x.classList.toggle('active', x === t));
    FK.$('#loginF').classList.toggle('hide', t.dataset.t !== 'login');
    FK.$('#regF').classList.toggle('hide', t.dataset.t !== 'register');
  });
  FK.$('.demo-acc').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    FK.$('#loginF').email.value = b.dataset.e; FK.$('#loginF').password.value = b.dataset.p;
  };
  FK.$('#loginF').onsubmit = e => {
    e.preventDefault();
    const u = FK.login(e.target.email.value, e.target.password.value);
    if (!u) { FK.$('#lErr').textContent = 'Wrong email or password.'; return; }
    FK.toast('Welcome, ' + u.name.split(' ')[0]);
    go(u);
  };
  FK.$('#regF').onsubmit = e => {
    e.preventDefault();
    const f = e.target, err = FK.$('#rErr');
    const v = Object.fromEntries(new FormData(f));
    if (v.name.trim().length < 2) return (err.textContent = 'Enter your name.');
    if (!/^\S+@\S+\.\S+$/.test(v.email)) return (err.textContent = 'Enter a valid email.');
    if (!/^[6-9]\d{9}$/.test(v.phone)) return (err.textContent = 'Enter a valid 10-digit mobile number.');
    if (v.password.length < 6) return (err.textContent = 'Password must be at least 6 characters.');
    try {
      const u = FK.register(v);
      FK.login(u.email, u.password);
      FK.toast('Account created!');
      go(u);
    } catch (ex) { err.textContent = ex.message; }
  };
})();
