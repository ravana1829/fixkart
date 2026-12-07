/* =========================================================
   FixKart – Data store (browser localStorage)
   This is a front-end demo: all data lives in your browser.
   Later you can replace these functions with real API calls
   (Node.js + Express + PostgreSQL) without changing the pages.
   ========================================================= */
(function () {
  'use strict';
  const FK = (window.FK = window.FK || {});

  const DB_KEY = 'fixkart_db_v1';
  const SESSION_KEY = 'fixkart_session';
  const CART_KEY = 'fixkart_cart';
  FK.KEYS = { DB_KEY, SESSION_KEY, CART_KEY };

  /* ---------- Business config (edit here) ---------- */
  FK.CONFIG = {
    city: 'Chennai',          // pilot launch city
    pinPrefix: '600',         // serviceable pincodes start with this
    fees: { inspection: 199, pickup: 99, delivery: 49, freeAbove: 999 },
    support: '1800-123-3490',
    email: 'support@fixkart.in'
  };

  FK.REPAIR_STATUSES = [
    'Booking Confirmed', 'Pickup Assigned', 'Picked Up', 'Received at Centre',
    'Under Inspection', 'Estimate Sent', 'Waiting for Approval', 'Repair in Progress',
    'Quality Testing', 'Ready for Delivery', 'Out for Delivery', 'Delivered'
  ];
  FK.REPAIR_STATUS_TA = {
    'Booking Confirmed': 'பதிவு முடிந்தது',
    'Pickup Assigned': 'Partner நியமிக்கப்பட்டார்',
    'Picked Up': 'பொருள் எடுக்கப்பட்டது',
    'Received at Centre': 'Repair centre பெற்றது',
    'Under Inspection': 'பரிசோதனை',
    'Estimate Sent': 'செலவு அனுப்பப்பட்டது',
    'Waiting for Approval': 'ஒப்புதலுக்காக காத்திருக்கிறது',
    'Repair in Progress': 'Repair நடக்கிறது',
    'Quality Testing': 'சோதனை',
    'Ready for Delivery': 'அனுப்பத் தயார்',
    'Out for Delivery': 'வழியில் உள்ளது',
    'Delivered': 'Customer பெற்றார்'
  };
  FK.ORDER_STATUSES = ['Placed', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered'];

  FK.CATEGORIES = [
    { id: 'tv', name: 'Televisions', ta: 'டிவி', icon: '📺', color: ['#5b6cff', '#8b5cf6'] },
    { id: 'washing', name: 'Washing Machines', ta: 'வாஷிங் மெஷின்', icon: '🧺', color: ['#22c1c3', '#3b82f6'] },
    { id: 'fridge', name: 'Refrigerators', ta: 'ஃப்ரிட்ஜ்', icon: '🧊', color: ['#38bdf8', '#6366f1'] },
    { id: 'ac', name: 'Air Conditioners', ta: 'ஏசி', icon: '❄️', color: ['#67e8f9', '#0ea5e9'] },
    { id: 'grinder', name: 'Wet Grinders', ta: 'கிரைண்டர்', icon: '⚙️', color: ['#fbbf24', '#f97316'] },
    { id: 'mixer', name: 'Mixer Grinders', ta: 'மிக்ஸி', icon: '🥤', color: ['#fb7185', '#f43f5e'] },
    { id: 'laptop', name: 'Laptops', ta: 'லேப்டாப்', icon: '💻', color: ['#64748b', '#1e293b'] },
    { id: 'mobile', name: 'Mobiles', ta: 'மொபைல்', icon: '📱', color: ['#a78bfa', '#ec4899'] },
    { id: 'accessories', name: 'Accessories', ta: 'உபகரணங்கள்', icon: '🎧', color: ['#34d399', '#059669'] }
  ];
  FK.TIME_SLOTS = ['9 AM – 12 PM', '12 PM – 3 PM', '3 PM – 6 PM', '6 PM – 8 PM'];
  FK.ISSUES = ['Not powering on', 'Strange noise', 'Display problem', 'Water leakage', 'Not cooling', 'Battery / charging', 'Broken part', 'Overheating', 'Other'];

  /* ---------- Seed data ---------- */
  function seed() {
    const now = Date.now();
    const H = 36e5, D = 864e5;
    const users = [
      { id: 'U1', name: 'FixKart Admin', email: 'admin@fixkart.in', password: 'admin123', role: 'admin', phone: '9000000001' },
      { id: 'U2', name: 'Ravi Kumar', email: 'tech@fixkart.in', password: 'tech123', role: 'technician', phone: '9000000002', skill: 'Appliances' },
      { id: 'U3', name: 'Priya S', email: 'tech2@fixkart.in', password: 'tech123', role: 'technician', phone: '9000000003', skill: 'Laptops & Mobiles' },
      { id: 'U4', name: 'Arun M', email: 'delivery@fixkart.in', password: 'del123', role: 'delivery', phone: '9000000004' },
      { id: 'U5', name: 'Karthik V', email: 'delivery2@fixkart.in', password: 'del123', role: 'delivery', phone: '9000000005' },
      { id: 'U6', name: 'Meena R', email: 'customer@fixkart.in', password: 'cust123', role: 'customer', phone: '9876543210',
        address: '12, 3rd Cross Street, Anna Nagar', pincode: '600040' }
    ];
    const P = (id, name, cat, brand, price, mrp, stock, rating, warranty, returnDays, specs, desc, featured) =>
      ({ id, name, cat, brand, price, mrp, stock, rating, warranty, returnDays, specs, desc, featured: !!featured });
    const products = [
      P('P101', 'Voltra 43" 4K Ultra HD Smart LED TV', 'tv', 'Voltra', 27999, 34990, 12, 4.4, '1 year + 1 year on panel', 7,
        { 'Screen size': '43 inch', Resolution: '3840 × 2160 (4K)', 'Smart OS': 'Android TV', Sound: '24 W Dolby Audio', Ports: '3 HDMI, 2 USB' },
        'Crisp 4K picture, built-in apps and voice remote. Free wall-mount installation in Chennai.', true),
      P('P102', 'Voltra 32" HD Ready Smart TV', 'tv', 'Voltra', 13499, 17990, 20, 4.2, '1 year', 7,
        { 'Screen size': '32 inch', Resolution: '1366 × 768', 'Smart OS': 'Android TV', Sound: '20 W' },
        'Compact smart TV for bedrooms and small halls.'),
      P('P103', 'Lumina 55" QLED 4K Google TV', 'tv', 'Lumina', 46990, 59990, 6, 4.6, '2 years', 7,
        { 'Screen size': '55 inch', Panel: 'QLED', 'Refresh rate': '60 Hz', Sound: '30 W' },
        'Vivid QLED colours with Google TV and hands-free voice control.', true),
      P('P201', 'AquaWave 7 kg Front Load Washing Machine', 'washing', 'AquaWave', 28490, 36500, 8, 4.5, '2 years, 10 years on motor', 10,
        { Capacity: '7 kg', Type: 'Front load, fully automatic', 'Spin speed': '1200 RPM', 'Energy rating': '5 star' },
        'In-built heater, 15 wash programs, inverter motor for silent operation.', true),
      P('P202', 'AquaWave 8 kg Semi Automatic Top Load', 'washing', 'AquaWave', 12990, 15990, 14, 4.1, '2 years', 10,
        { Capacity: '8 kg', Type: 'Semi automatic', 'Wash programs': '3' }, 'Budget friendly twin-tub with powerful wash.'),
      P('P301', 'FrostLine 253 L Double Door Refrigerator', 'fridge', 'FrostLine', 25990, 31990, 9, 4.3, '1 year, 10 years compressor', 10,
        { Capacity: '253 L', Type: 'Frost free, double door', 'Energy rating': '3 star', Compressor: 'Inverter' },
        'Convertible freezer, stabiliser-free operation, toughened glass shelves.', true),
      P('P302', 'FrostLine 190 L Single Door Refrigerator', 'fridge', 'FrostLine', 14490, 17990, 3, 4.0, '1 year, 10 years compressor', 10,
        { Capacity: '190 L', Type: 'Direct cool', 'Energy rating': '4 star' }, 'Perfect for small families. Base drawer for vegetables.'),
      P('P401', 'CoolBreeze 1.5 Ton 5 Star Inverter Split AC', 'ac', 'CoolBreeze', 38990, 52990, 7, 4.5, '1 year, 10 years compressor', 7,
        { Capacity: '1.5 Ton', Type: 'Split inverter', 'Energy rating': '5 star', Condenser: '100% copper' },
        'Fast cooling even at 52°C. Free standard installation.', true),
      P('P402', 'CoolBreeze 1 Ton 3 Star Split AC', 'ac', 'CoolBreeze', 29490, 39990, 5, 4.2, '1 year', 7,
        { Capacity: '1 Ton', Type: 'Split', 'Energy rating': '3 star' }, 'Ideal for rooms up to 110 sq ft.'),
      P('P501', 'Annapoorna 2 L Table Top Wet Grinder', 'grinder', 'Annapoorna', 6490, 7990, 18, 4.4, '2 years, 5 years motor', 10,
        { Capacity: '2 L', Motor: '150 W', Drum: 'Stainless steel', Extras: 'Atta kneader, coconut scraper' },
        'Soft idli-dosa batter every time. Tilting drum for easy cleaning.', true),
      P('P502', 'Annapoorna 3 L Tilting Wet Grinder', 'grinder', 'Annapoorna', 8990, 10990, 4, 4.3, '2 years', 10,
        { Capacity: '3 L', Motor: '200 W' }, 'Larger drum for joint families.'),
      P('P601', 'Spinex 750 W Mixer Grinder (3 Jars)', 'mixer', 'Spinex', 3299, 4999, 30, 4.3, '2 years', 10,
        { Power: '750 W', Jars: '3 stainless steel', Speed: '3 + pulse' }, 'Heavy-duty motor for chutneys and masala.', true),
      P('P602', 'Spinex 1000 W Juicer Mixer Grinder', 'mixer', 'Spinex', 4999, 6999, 0, 4.2, '2 years', 10,
        { Power: '1000 W', Jars: '4 incl. juicer' }, 'Juicer jar with pulp filter.'),
      P('P701', 'Nexa Book 14 – Core i5, 16 GB, 512 GB SSD', 'laptop', 'Nexa', 58990, 72990, 6, 4.5, '1 year onsite', 7,
        { Processor: 'Intel Core i5 (13th gen)', RAM: '16 GB', Storage: '512 GB SSD', Display: '14" FHD IPS', Weight: '1.4 kg' },
        'Thin and light laptop for work and study. Backlit keyboard.', true),
      P('P702', 'Nexa Book 15 – Ryzen 5, 8 GB, 512 GB SSD', 'laptop', 'Nexa', 42990, 52990, 10, 4.3, '1 year', 7,
        { Processor: 'AMD Ryzen 5', RAM: '8 GB', Storage: '512 GB SSD', Display: '15.6" FHD' }, 'Reliable everyday laptop.'),
      P('P801', 'Pixa 5G (8 GB + 128 GB)', 'mobile', 'Pixa', 17999, 21999, 25, 4.3, '1 year', 7,
        { Display: '6.6" AMOLED 120 Hz', Camera: '50 MP + 8 MP', Battery: '5000 mAh', Charging: '33 W fast' },
        'Smooth 5G phone with all-day battery.', true),
      P('P802', 'Pixa Lite 4G (4 GB + 64 GB)', 'mobile', 'Pixa', 8999, 10999, 15, 4.0, '1 year', 7,
        { Display: '6.5" HD+', Battery: '5000 mAh' }, 'Simple, dependable smartphone.'),
      P('P901', 'SoundPod Wireless Earbuds', 'accessories', 'SoundPod', 1799, 3499, 40, 4.1, '6 months', 7,
        { Playback: '30 hours', Bluetooth: '5.3', ANC: 'Yes' }, 'Noise-cancelling earbuds with fast charge.'),
      P('P902', 'VoltGuard 5-Socket Surge Protector', 'accessories', 'VoltGuard', 899, 1299, 50, 4.4, '1 year', 7,
        { Sockets: '5', Cable: '2 m', Protection: 'Surge + spike' }, 'Protect your TV and laptop from voltage spikes.')
    ];

    const h = (status, at, note, by) => ({ status, at, note: note || '', by: by || 'System' });
    const repairs = [
      {
        id: 'FK-RJ-2001', customerId: 'U6', category: 'washing', brand: 'AquaWave', model: 'AW-7FL',
        problem: 'Drum is not spinning during the wash cycle and makes a loud grinding noise.',
        issues: ['Strange noise'], photos: [], mode: 'pickup',
        address: '12, 3rd Cross Street, Anna Nagar', pincode: '600040', phone: '9876543210',
        date: new Date(now - 3 * D).toISOString().slice(0, 10), slot: '9 AM – 12 PM',
        status: 'Waiting for Approval', pickupPartnerId: 'U4', technicianId: 'U2', deliveryPartnerId: null,
        condition: 'Minor scratches on top panel. Power cord and hoses intact.',
        estimate: { fault: 'Worn drum bearing and loose drive belt', parts: [{ name: 'Drum bearing kit', cost: 850 }, { name: 'Drive belt', cost: 350 }], labour: 600, days: 2, notes: 'Machine will be fully tested with a full wash cycle.', at: now - 5 * H },
        rejected: false, payment: null, work: null, qc: null, otp: null,
        history: [
          h('Booking Confirmed', now - 3 * D, 'Booked online', 'Meena R'),
          h('Pickup Assigned', now - 3 * D + 2 * H, 'Partner: Arun M', 'FixKart Admin'),
          h('Picked Up', now - 2 * D, 'Condition recorded with photos', 'Arun M'),
          h('Received at Centre', now - 2 * D + 4 * H, '', 'Arun M'),
          h('Under Inspection', now - D, '', 'Ravi Kumar'),
          h('Estimate Sent', now - 5 * H, 'Estimate total ₹1,899', 'Ravi Kumar'),
          h('Waiting for Approval', now - 5 * H, '', 'System')
        ],
        createdAt: now - 3 * D, updatedAt: now - 5 * H
      },
      {
        id: 'FK-RJ-2002', customerId: 'U6', category: 'laptop', brand: 'Nexa', model: 'Nexa Book 14',
        problem: 'Laptop battery drains within 30 minutes and charger gets hot.',
        issues: ['Battery / charging'], photos: [], mode: 'pickup', dataConsent: true,
        address: '12, 3rd Cross Street, Anna Nagar', pincode: '600040', phone: '9876543210',
        date: new Date(now - 12 * D).toISOString().slice(0, 10), slot: '3 PM – 6 PM',
        status: 'Delivered', pickupPartnerId: 'U5', technicianId: 'U3', deliveryPartnerId: 'U5',
        condition: 'Good condition. Charger included.',
        estimate: { fault: 'Battery health 41%, swollen cell', parts: [{ name: 'Original battery 56 Wh', cost: 3400 }], labour: 500, days: 1, notes: '', at: now - 10 * D },
        rejected: false,
        payment: { mode: 'UPI', status: 'Paid', amount: 3999, ref: 'PAY-5001', at: now - 10 * D },
        work: { notes: 'Replaced battery, updated BIOS, calibrated battery.', parts: ['Original battery 56 Wh'], at: now - 9 * D },
        qc: { checks: ['Powers on', 'Core function tested', 'No overheating', 'Cleaned & packed'], notes: 'Battery backup 5h+', at: now - 9 * D },
        otp: '4321',
        history: [
          h('Booking Confirmed', now - 12 * D, '', 'Meena R'),
          h('Pickup Assigned', now - 12 * D + H, 'Partner: Karthik V', 'FixKart Admin'),
          h('Picked Up', now - 11 * D, '', 'Karthik V'),
          h('Received at Centre', now - 11 * D + 3 * H, '', 'Karthik V'),
          h('Under Inspection', now - 10 * D - 4 * H, '', 'Priya S'),
          h('Estimate Sent', now - 10 * D - 2 * H, 'Estimate total ₹3,999', 'Priya S'),
          h('Waiting for Approval', now - 10 * D - 2 * H, '', 'System'),
          h('Repair in Progress', now - 10 * D, 'Estimate approved, paid via UPI', 'Meena R'),
          h('Quality Testing', now - 9 * D - 3 * H, '', 'Priya S'),
          h('Ready for Delivery', now - 9 * D, 'QC passed', 'Priya S'),
          h('Out for Delivery', now - 8 * D - 3 * H, '', 'Karthik V'),
          h('Delivered', now - 8 * D, 'OTP verified', 'Karthik V')
        ],
        createdAt: now - 12 * D, updatedAt: now - 8 * D
      },
      {
        id: 'FK-RJ-2003', customerId: 'U6', category: 'mixer', brand: 'Spinex', model: '750 W',
        problem: 'Mixer stops after 10 seconds and smells of burning.',
        issues: ['Overheating'], photos: [], mode: 'pickup',
        address: '12, 3rd Cross Street, Anna Nagar', pincode: '600040', phone: '9876543210',
        date: new Date(now + D).toISOString().slice(0, 10), slot: '12 PM – 3 PM',
        status: 'Booking Confirmed', pickupPartnerId: null, technicianId: null, deliveryPartnerId: null,
        condition: '', estimate: null, rejected: false, payment: null, work: null, qc: null, otp: null,
        history: [h('Booking Confirmed', now - 2 * H, 'Booked online', 'Meena R')],
        createdAt: now - 2 * H, updatedAt: now - 2 * H
      },
      {
        id: 'FK-RJ-2004', customerId: 'U6', category: 'fridge', brand: 'FrostLine', model: 'FL-190',
        problem: 'Not cooling properly, freezer has ice build-up.',
        issues: ['Not cooling'], photos: [], mode: 'pickup',
        address: '12, 3rd Cross Street, Anna Nagar', pincode: '600040', phone: '9876543210',
        date: new Date(now - D).toISOString().slice(0, 10), slot: '9 AM – 12 PM',
        status: 'Received at Centre', pickupPartnerId: 'U4', technicianId: 'U2', deliveryPartnerId: null,
        condition: 'Door gasket slightly torn. Body dent on left side (photo taken).',
        estimate: null, rejected: false, payment: null, work: null, qc: null, otp: null,
        history: [
          h('Booking Confirmed', now - D - 6 * H, '', 'Meena R'),
          h('Pickup Assigned', now - D - 5 * H, 'Partner: Arun M', 'FixKart Admin'),
          h('Picked Up', now - D, 'Dent on left side noted', 'Arun M'),
          h('Received at Centre', now - 20 * H, '', 'Arun M')
        ],
        createdAt: now - D - 6 * H, updatedAt: now - 20 * H
      }
    ];

    const orders = [
      {
        id: 'FK-ORD-1001', customerId: 'U6',
        items: [{ pid: 'P601', name: 'Spinex 750 W Mixer Grinder (3 Jars)', price: 3299, qty: 1 }],
        subtotal: 3299, delivery: 0, total: 3299,
        name: 'Meena R', phone: '9876543210', address: '12, 3rd Cross Street, Anna Nagar', pincode: '600040', city: 'Chennai',
        payment: { method: 'UPI', status: 'Paid', ref: 'PAY-5000' },
        status: 'Delivered',
        history: [h('Placed', now - 20 * D), h('Packed', now - 19 * D), h('Shipped', now - 19 * D), h('Out for Delivery', now - 18 * D), h('Delivered', now - 18 * D)],
        createdAt: now - 20 * D
      },
      {
        id: 'FK-ORD-1002', customerId: 'U6',
        items: [{ pid: 'P901', name: 'SoundPod Wireless Earbuds', price: 1799, qty: 1 }, { pid: 'P902', name: 'VoltGuard 5-Socket Surge Protector', price: 899, qty: 1 }],
        subtotal: 2698, delivery: 0, total: 2698,
        name: 'Meena R', phone: '9876543210', address: '12, 3rd Cross Street, Anna Nagar', pincode: '600040', city: 'Chennai',
        payment: { method: 'COD', status: 'Pending', ref: '' },
        status: 'Shipped',
        history: [h('Placed', now - 2 * D), h('Packed', now - D), h('Shipped', now - 6 * H)],
        createdAt: now - 2 * D
      }
    ];
    const payments = [
      { id: 'PAY-5000', type: 'order', refId: 'FK-ORD-1001', amount: 3299, method: 'UPI', status: 'Paid', at: now - 20 * D },
      { id: 'PAY-5001', type: 'repair', refId: 'FK-RJ-2002', amount: 3999, method: 'UPI', status: 'Paid', at: now - 10 * D }
    ];
    const tickets = [
      { id: 'FK-TKT-301', customerId: 'U6', subject: 'When will my earbuds arrive?', refId: 'FK-ORD-1002', message: 'Order shows shipped. Expected date?', status: 'Open', reply: '', createdAt: now - 5 * H }
    ];
    const notifications = [
      { id: 'N1', userId: 'U6', text: 'Estimate ready for FK-RJ-2001 – please approve', link: 'track.html?id=FK-RJ-2001', at: now - 5 * H, read: false },
      { id: 'N2', userId: 'U1', text: 'New repair booking FK-RJ-2003 (Mixer Grinders)', link: 'admin.html#repairs', at: now - 2 * H, read: false },
      { id: 'N3', userId: 'U2', text: 'FK-RJ-2004 reached the centre – ready for inspection', link: 'technician.html', at: now - 20 * H, read: false }
    ];
    return {
      version: 1, users, products, orders, repairs, payments, tickets, notifications,
      counters: { order: 1002, repair: 2004, ticket: 301, user: 10, product: 1000, payment: 5001, note: 10 }
    };
  }

  /* ---------- Persistence ---------- */
  let cache = null;
  FK.db = function () {
    if (cache) return cache;
    try { cache = JSON.parse(localStorage.getItem(DB_KEY)); } catch (e) { cache = null; }
    if (!cache || cache.version !== 1) { cache = seed(); FK.save(); }
    return cache;
  };
  FK.save = function () {
    try { localStorage.setItem(DB_KEY, JSON.stringify(cache)); }
    catch (e) { alert('Browser storage is full (photos may be too large). Use "Reset demo data" in the footer.'); }
  };
  FK._invalidate = function () { cache = null; };
  FK.reset = function () {
    localStorage.removeItem(DB_KEY); localStorage.removeItem(CART_KEY); sessionStorage.removeItem(SESSION_KEY);
    cache = null; FK.db();
  };
  FK.nextId = function (type) {
    const d = FK.db();
    d.counters[type] = (d.counters[type] || 0) + 1;
    FK.save();
    const pre = { order: 'FK-ORD-', repair: 'FK-RJ-', ticket: 'FK-TKT-', user: 'U', product: 'P', payment: 'PAY-', note: 'N' }[type] || '';
    return pre + d.counters[type];
  };

  /* ---------- Auth (session per browser tab) ---------- */
  FK.user = function () {
    const id = sessionStorage.getItem(SESSION_KEY);
    return id ? FK.db().users.find(u => u.id === id) || null : null;
  };
  FK.login = function (email, password) {
    const u = FK.db().users.find(x => x.email.toLowerCase() === String(email).trim().toLowerCase() && x.password === password);
    if (u) sessionStorage.setItem(SESSION_KEY, u.id);
    return u || null;
  };
  FK.logout = function () { sessionStorage.removeItem(SESSION_KEY); };
  FK.register = function (data) {
    const d = FK.db();
    if (d.users.some(u => u.email.toLowerCase() === data.email.trim().toLowerCase())) throw new Error('This email is already registered.');
    const u = { id: FK.nextId('user'), name: data.name.trim(), email: data.email.trim(), phone: data.phone.trim(), password: data.password,
      role: data.role || 'customer', address: data.address || '', pincode: data.pincode || '', createdAt: Date.now() };
    d.users.push(u); FK.save();
    return u;
  };
  FK.userById = id => FK.db().users.find(u => u.id === id) || null;
  FK.staff = role => FK.db().users.filter(u => u.role === role);
  FK.homeFor = role => ({ admin: 'admin.html', technician: 'technician.html', delivery: 'delivery.html' }[role] || 'account.html');

  /* ---------- Catalogue ---------- */
  FK.product = id => FK.db().products.find(p => p.id === id) || null;
  FK.cat = id => FK.CATEGORIES.find(c => c.id === id) || { id, name: id, ta: '', icon: '🔌', color: ['#94a3b8', '#475569'] };

  /* ---------- Cart ---------- */
  FK.getCart = function () { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; } };
  FK.setCart = function (c) { localStorage.setItem(CART_KEY, JSON.stringify(c)); };
  FK.addToCart = function (pid, qty) {
    const p = FK.product(pid); if (!p) return false;
    const c = FK.getCart(); const line = c.find(l => l.pid === pid);
    const want = (line ? line.qty : 0) + (qty || 1);
    if (want > p.stock) return false;
    if (line) line.qty = want; else c.push({ pid, qty: qty || 1 });
    FK.setCart(c); return true;
  };
  FK.cartCount = () => FK.getCart().reduce((s, l) => s + l.qty, 0);
  FK.cartItems = () => FK.getCart().map(l => ({ ...l, p: FK.product(l.pid) })).filter(l => l.p);
  FK.cartTotals = function () {
    const subtotal = FK.cartItems().reduce((s, l) => s + l.p.price * l.qty, 0);
    const delivery = subtotal === 0 || subtotal >= FK.CONFIG.fees.freeAbove ? 0 : FK.CONFIG.fees.delivery;
    const mrp = FK.cartItems().reduce((s, l) => s + l.p.mrp * l.qty, 0);
    return { subtotal, delivery, total: subtotal + delivery, savings: mrp - subtotal };
  };

  /* ---------- Repairs ---------- */
  FK.repair = id => FK.db().repairs.find(r => r.id === id) || null;
  FK.order = id => FK.db().orders.find(o => o.id === id) || null;
  FK.setRepairStatus = function (job, status, note) {
    const by = (FK.user() || {}).name || 'System';
    job.status = status;
    job.history.push({ status, at: Date.now(), note: note || '', by });
    job.updatedAt = Date.now();
  };
  FK.repairBill = function (job) {
    const f = FK.CONFIG.fees;
    if (job.rejected) return { parts: 0, labour: 0, pickup: 0, inspection: f.inspection, total: f.inspection };
    if (!job.estimate) return null;
    const parts = job.estimate.parts.reduce((s, x) => s + Number(x.cost || 0), 0);
    const labour = Number(job.estimate.labour || 0);
    return { parts, labour, pickup: f.pickup, inspection: 0, total: parts + labour + f.pickup };
  };
  FK.addPayment = function (type, refId, amount, method, status) {
    const pay = { id: FK.nextId('payment'), type, refId, amount, method, status, at: Date.now() };
    FK.db().payments.push(pay); FK.save();
    return pay;
  };

  /* ---------- Notifications ---------- */
  FK.notify = function (userId, text, link) {
    if (!userId) return;
    FK.db().notifications.push({ id: FK.nextId('note'), userId, text, link: link || '', at: Date.now(), read: false });
    FK.save();
  };
  FK.notifyRole = function (role, text, link) { FK.staff(role).forEach(u => FK.notify(u.id, text, link)); };

  /* ---------- Utilities ---------- */
  FK.money = n => '₹' + Number(n || 0).toLocaleString('en-IN');
  FK.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  FK.fmtDate = ts => ts ? new Date(ts).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–';
  FK.fmtDay = ts => ts ? new Date(ts).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '–';
  FK.ago = function (ts) {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    return Math.floor(s / 86400) + ' d ago';
  };
  FK.qs = name => new URLSearchParams(location.search).get(name);
  FK.otp = () => String(Math.floor(1000 + Math.random() * 9000));
  FK.serviceable = pin => /^\d{6}$/.test(pin) && pin.startsWith(FK.CONFIG.pinPrefix);
})();
