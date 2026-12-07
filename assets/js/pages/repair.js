(function () {
  const FK = window.FK;
  FK.renderHeader('repair');
  FK.renderFooter();
  const main = FK.$('#repairMain');
  const u = FK.requireRole(['customer'], '#repairMain');
  if (!u) return;

  const f = FK.CONFIG.fees;
  const preCat = FK.qs('cat');
  const today = new Date().toISOString().slice(0, 10);
  let photos = [];

  main.innerHTML = `<form id="rForm" class="two-col" novalidate>
    <div class="stack">
      <div class="card card-pad">
        <h3>1. What needs repair?</h3><p class="muted">Product category தேர்வு செய்யவும்</p>
        <div class="opt-grid">${FK.CATEGORIES.map(c => `<label class="opt"><input type="radio" name="category" value="${c.id}" ${preCat === c.id ? 'checked' : ''}><span><i>${c.icon}</i>${c.name}</span></label>`).join('')}</div>
        <div class="form-grid mt">
          <div class="field"><label>Brand</label><input name="brand" placeholder="e.g. AquaWave" required></div>
          <div class="field"><label>Model (optional)</label><input name="model" placeholder="Model number on the sticker"></div>
        </div>
        <div class="field"><label>Common issues</label><div class="chips">${FK.ISSUES.map(i => `<label class="chip"><input type="checkbox" name="issues" value="${i}"><span>${i}</span></label>`).join('')}</div></div>
        <div class="field"><label>Describe the problem</label><textarea name="problem" placeholder="What happens? Since when? Any error code or sound? / என்ன பிரச்சினை என்று எழுதவும்" required></textarea></div>
        <div class="field"><label>Photos (optional, up to 3)</label><input type="file" id="photoIn" accept="image/*" multiple><span class="hint">Photos help the technician understand the issue faster.</span><div class="photo-row" id="photoRow"></div></div>
      </div>

      <div class="card card-pad">
        <h3>2. Service type</h3>
        <div class="grid grid-2">
          <label class="pay-opt"><input type="radio" name="mode" value="pickup" checked><div><b>🚚 Pickup & return</b><small>We collect it, repair at our centre, and deliver back. Fee ${FK.money(f.pickup)}.</small></div></label>
          <label class="pay-opt" style="opacity:.55;cursor:not-allowed"><input type="radio" name="mode" value="onsite" disabled><div><b>🏠 Technician home visit</b><small>For large appliances – coming in Phase 2</small></div></label>
        </div>
      </div>

      <div class="card card-pad">
        <h3>3. Pickup address & time</h3><p class="muted">Pilot area: ${FK.CONFIG.city} (pincodes starting ${FK.CONFIG.pinPrefix})</p>
        <div class="form-grid">
          <div class="field full"><label>Address</label><textarea name="address" required style="min-height:70px">${FK.esc(u.address || '')}</textarea></div>
          <div class="field"><label>Pincode</label><input name="pincode" maxlength="6" required value="${FK.esc(u.pincode || '')}"></div>
          <div class="field"><label>Mobile number</label><input name="phone" maxlength="10" required value="${FK.esc(u.phone || '')}"></div>
          <div class="field"><label>Preferred date</label><input type="date" name="date" min="${today}" value="${today}" required></div>
          <div class="field"><label>Time slot</label><select name="slot">${FK.TIME_SLOTS.map(s => `<option>${s}</option>`).join('')}</select></div>
        </div>
      </div>
    </div>

    <aside class="card card-pad sticky">
      <h3>Booking summary</h3>
      <div id="sumBox" class="muted">Choose a category to continue.</div>
      <hr class="sep">
      <div class="sum-row"><span>Pickup & return</span><b>${FK.money(f.pickup)}</b></div>
      <div class="sum-row"><span>Inspection fee</span><b>${FK.money(f.inspection)}*</b></div>
      <div class="sum-row"><span>Parts & labour</span><b>After inspection</b></div>
      <p><small class="muted">* Inspection fee is waived if you approve the estimate. If you reject it, only ${FK.money(f.inspection)} is charged and your product is returned unrepaired.</small></p>
      <label class="check"><input type="checkbox" name="agree"> I understand repair starts only after I approve the estimate, and agree to the inspection-fee policy.</label>
      <label class="check hide" id="dataWrap"><input type="checkbox" name="dataConsent"> I have backed up my data. FixKart will not access or reset my data without asking me first.</label>
      <p class="err" id="rErr"></p>
      <button class="btn btn-accent btn-block btn-lg" type="submit">Confirm booking</button>
      <p class="mt center"><small class="muted">No payment needed now.</small></p>
    </aside></form>`;

  const form = FK.$('#rForm');
  function updateSummary() {
    const cat = form.category.value;
    const c = cat ? FK.cat(cat) : null;
    FK.$('#dataWrap').classList.toggle('hide', !['laptop', 'mobile'].includes(cat));
    FK.$('#sumBox').innerHTML = c ? `<div class="row">${FK.thumb(cat)}<div><b>${c.name}</b><br><small>${FK.esc(form.brand.value || 'Brand')} ${FK.esc(form.model.value)}</small></div></div>
      <p class="mt"><small>📅 ${FK.esc(form.date.value)} · ${FK.esc(form.slot.value)}</small></p>` : 'Choose a category to continue.';
  }
  form.addEventListener('input', updateSummary);
  form.addEventListener('change', updateSummary);
  updateSummary();

  FK.$('#photoIn').onchange = async e => {
    const files = Array.from(e.target.files).slice(0, 3 - photos.length);
    for (const file of files) { try { photos.push(await FK.readPhoto(file)); } catch (er) { FK.toast('Could not read image', 'bad'); } }
    e.target.value = '';
    FK.$('#photoRow').innerHTML = photos.map((p, i) => `<img src="${p}" alt="Photo ${i + 1}" title="Click to remove" data-i="${i}" style="cursor:pointer">`).join('');
  };
  FK.$('#photoRow').onclick = e => {
    if (e.target.dataset.i != null) { photos.splice(+e.target.dataset.i, 1); FK.$('#photoIn').dispatchEvent(new Event('change')); }
  };

  form.onsubmit = e => {
    e.preventDefault();
    const err = FK.$('#rErr'); err.textContent = '';
    const v = {
      category: form.category.value, brand: form.brand.value.trim(), model: form.model.value.trim(),
      issues: FK.$$('input[name=issues]:checked').map(i => i.value), problem: form.problem.value.trim(),
      address: form.address.value.trim(), pincode: form.pincode.value.trim(), phone: form.phone.value.trim(),
      date: form.date.value, slot: form.slot.value
    };
    if (!v.category) return (err.textContent = 'Please choose what needs repair.');
    if (!v.brand) return (err.textContent = 'Please enter the brand.');
    if (v.problem.length < 8) return (err.textContent = 'Please describe the problem in a few words.');
    if (!v.address) return (err.textContent = 'Please enter the pickup address.');
    if (!FK.serviceable(v.pincode)) return (err.textContent = `Sorry, we currently serve only ${FK.CONFIG.city} pincodes starting with ${FK.CONFIG.pinPrefix}.`);
    if (!/^[6-9]\d{9}$/.test(v.phone)) return (err.textContent = 'Enter a valid 10-digit mobile number.');
    if (!v.date || v.date < today) return (err.textContent = 'Choose today or a future date.');
    if (!form.agree.checked) return (err.textContent = 'Please accept the estimate & inspection-fee policy.');
    const needsData = ['laptop', 'mobile'].includes(v.category);
    if (needsData && !form.dataConsent.checked) return (err.textContent = 'Please confirm the data-privacy note for laptops/mobiles.');

    const id = FK.nextId('repair');
    const job = Object.assign(v, {
      id, customerId: u.id, photos, mode: 'pickup', dataConsent: needsData ? true : undefined,
      status: 'Booking Confirmed', pickupPartnerId: null, technicianId: null, deliveryPartnerId: null,
      condition: '', conditionPhoto: '', estimate: null, rejected: false, payment: null, work: null, qc: null, otp: null,
      history: [{ status: 'Booking Confirmed', at: Date.now(), note: 'Booked online', by: u.name }],
      createdAt: Date.now(), updatedAt: Date.now()
    });
    FK.db().repairs.push(job);
    if (!u.address) { u.address = v.address; u.pincode = v.pincode; }
    FK.save();
    FK.notifyRole('admin', `New repair booking ${id} (${FK.cat(v.category).name})`, 'admin.html#repairs');
    FK.notify(u.id, `Repair booking ${id} confirmed`, 'track.html?id=' + id);
    FK.renderHeader('repair');
    window.scrollTo(0, 0);
    main.innerHTML = `<div class="card success-box"><div class="big">🛠️</div><h2>Repair booked!</h2>
      <p class="muted">Repair Job ID உருவாக்கப்பட்டது. We'll assign a pickup partner shortly.</p>
      <div class="idbox">${id}</div>
      <p>Pickup on <b>${FK.esc(v.date)}</b>, ${FK.esc(v.slot)}</p>
      <div class="row" style="justify-content:center"><a class="btn" href="track.html?id=${id}">Track this repair</a><a class="btn btn-ghost" href="account.html#repairs">My repairs</a></div></div>`;
  };
})();
