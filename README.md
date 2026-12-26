# FixKart – Buy • Repair • Rely

Kitchen appliance repair service website (front-end demo).
Mixer, Mixer Grinder, Wet Grinder, Electric Induction Stove, Gas Stove, Pressure Cooker – repair & sales.

## How to run (VS Code + Live Server)

1. Unzip `FixKart.zip`.
2. VS Code → **File → Open Folder** → select the `fixkart` folder.
3. Install the **Live Server** extension (by Ritwick Dey) if you don't have it.
4. Right-click `index.html` → **Open with Live Server**.
5. The site opens at `http://127.0.0.1:5500/index.html`.

No npm install, no backend needed. All data is saved in your browser (localStorage).
To start fresh, click **Reset demo data** at the bottom of any page.

## Demo logins

| Role | Email | Password | Opens |
|---|---|---|---|
| Customer | customer@fixkart.in | cust123 | Website + My Account |
| Admin | admin@fixkart.in | admin123 | admin.html |
| Technician | tech@fixkart.in | tech123 | technician.html |
| Technician 2 | tech2@fixkart.in | tech123 | technician.html |
| Delivery partner | delivery@fixkart.in | del123 | delivery.html |
| Delivery partner 2 | delivery2@fixkart.in | del123 | delivery.html |

Each browser **tab** keeps its own login, so you can open Admin in one tab and
Customer in another and watch updates move between them live.

## Full repair flow to try (12 statuses)

1. **Customer** → Book Repair → fill form (pincode must start with `600`) → gets `FK-RJ-…` ID → *Booking Confirmed*
2. **Admin** → Repair Jobs → Manage → assign pickup partner (*Pickup Assigned*) and technician
3. **Delivery** → Pickups → Confirm pickup with condition notes/photo (*Picked Up*) → Hand over at centre (*Received at Centre*)
4. **Technician** → Start inspection (*Under Inspection*) → Prepare estimate (*Estimate Sent → Waiting for Approval*)
5. **Customer** → Track → Approve & pay (UPI/Card/Pay on delivery) (*Repair in Progress*) — or Reject (₹199 inspection fee, returned unrepaired)
6. **Technician** → Record work (*Quality Testing*) → Pass QC checklist (*Ready for Delivery*)
7. **Admin** → assign return delivery partner
8. **Delivery** → Start delivery (*Out for Delivery*, OTP sent to customer) → enter OTP, collect payment if pending (*Delivered*)
9. **Customer** → Track → View invoice → Print / Save PDF

Seed data already has jobs at different stages (FK-RJ-2001 is waiting for approval,
FK-RJ-2004 is at the centre for the technician) so you can try each panel right away.

## Shopping flow

Shop → filter/search → product page → Add to cart → Checkout (login as customer)
→ address + payment (simulated) → Order ID → Track. Admin updates order status
(Placed → Packed → Shipped → Out for Delivery → Delivered). Stock reduces on order
and is restored on cancellation.

## Folder structure

```
fixkart/
├── index.html          Home
├── shop.html           Product list with filters
├── product.html        Product details
├── cart.html           Cart
├── checkout.html       Address + payment
├── repair.html         Repair booking form
├── track.html          Track repair / order, approve estimate, OTP, invoice
├── login.html          Login / register (all roles)
├── account.html        Customer profile, orders, repairs, support tickets
├── admin.html          Admin panel
├── technician.html     Technician panel
├── delivery.html       Delivery partner panel
└── assets/
    ├── css/style.css
    └── js/
        ├── store.js    Data layer + business config (fees, city, statuses, seed data)
        ├── ui.js       Header, footer, modals, toasts, shared components
        └── pages/*.js  One script per page
```

## Change business settings

Open `assets/js/store.js` → `FK.CONFIG`:
city, serviceable pincode prefix, inspection fee (₹199), pickup fee (₹99),
delivery fee and free-delivery limit. After editing seed data, click **Reset demo data**.

## Important – this is a front-end demo

- Passwords are stored in plain text in the browser and payments are simulated.
  This is fine for learning and demos, **not for real customers**.
- Next step (Phase 2): move `store.js` functions to a real backend
  (Node.js + Express + PostgreSQL), add hashed passwords, a real payment gateway
  (Razorpay/Cashfree etc.), SMS OTP, and HTTPS hosting.
- Card PIN, CVV and UPI PIN are never asked for or stored.
- Check GST, business registration, consumer-protection, e-commerce and
  data-protection rules with qualified professionals before launch.
