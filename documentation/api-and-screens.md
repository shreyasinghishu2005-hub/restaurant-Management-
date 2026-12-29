# API Endpoints & Frontend Screen Map

## 1. REST API Surface (`/api`)

- **Auth (`/api/auth`):** `POST /login`, `POST /register-customer`, `GET /me`, `GET /demo-accounts`
- **Restaurants & Branches (`/api/restaurants`):** `GET /current`, `GET /branches`, `POST /branches`, `PATCH /branches/:id`
- **Menu & Recipes (`/api/menu`):** `GET /categories`, `POST /categories`, `GET /items`, `POST /items`, `PATCH /items/:id`, `PATCH /items/:id/availability`, `PATCH /items/:id/dynamic-price`, `POST /combos`, `GET /recipes/:menuItemId`, `PUT /recipes/:menuItemId`
- **Tables & Reservations (`/api/tables`):** `GET /`, `POST /`, `PATCH /:id/status`, `POST /:id/checkin`, `POST /transfer`, `POST /merge`, `GET /:id/qr`, `GET /reservations`, `POST /reservations`, `PATCH /reservations/:id/status`
- **Orders (`/api/orders`):** `GET /`, `POST /`, `GET /:id`, `PATCH /:id/status`, `POST /:id/items`, `PATCH /:id/discount`, `POST /:id/cancel`, `POST /split`, `POST /merge`, `POST /:id/reprint`
- **Kitchen Display (`/api/kds`):** `GET /tickets`, `PATCH /tickets/:id/status`, `PATCH /tickets/:id/items/:itemIndex`
- **Billing & Payments (`/api/billing`):** `POST /checkout`, `POST /refund`, `GET /invoices/:orderId`, `GET /reconciliation`, `POST /reconciliation`
- **Inventory & Suppliers (`/api/inventory`, `/api/suppliers`):** `GET /ingredients`, `POST /ingredients`, `POST /stock-movement`, `POST /wastage`, `GET /alerts`, `GET /suppliers`, `POST /suppliers`, `GET /purchase-orders`, `POST /purchase-orders`, `PATCH /purchase-orders/:id/receive`, `GET /price-comparison`
- **Staff HR (`/api/staff`):** `GET /employees`, `POST /employees`, `POST /attendance/clock`, `GET /shifts`, `POST /shifts`, `GET /leaves`, `POST /leaves`, `PATCH /leaves/:id`, `GET /tasks`, `POST /tasks`, `GET /activity-logs`
- **Customer CRM (`/api/crm`):** `GET /customers`, `POST /customers`, `GET /customers/:id`, `GET /coupons`, `POST /coupons`, `POST /coupons/validate`, `GET /feedback`, `POST /feedback`
- **Finance & Reports (`/api/finance`, `/api/reports`):** `GET /expenses`, `POST /expenses`, `GET /pnl`, `GET /dashboard`, `GET /sales`, `GET /categories`, `GET /items`, `GET /staff-performance`, `GET /taxes`, `GET /retention`
- **Smart AI & WhatsApp (`/api/smart`):** `GET /forecast`, `GET /alerts`, `GET /whatsapp/logs`, `POST /whatsapp/send`
- **Consumer Portal (`/api/consumer`):** `GET /menu`, `POST /orders`, `GET /orders`, `POST /reservations`, `GET /profile`, `POST /feedback`
- **Super Admin SaaS (`/api/saas`):** `GET /overview`, `GET /tenants`, `POST /tenants`, `PATCH /tenants/:id/status`, `PATCH /tenants/:id/subscription`, `GET /tickets`, `POST /tickets`, `PATCH /tickets/:id`

## 2. Frontend Screen Map

- `/` — Atmospheric Frosted Glass Welcome Portal & Quick Role Switcher + Branch Selector
- `/login` — Unified Staff, Owner, Super Admin & Customer Sign-in / Registration
- `/dashboard` — Owner / Admin / Manager Command Center (12 KPIs, charts, quick actions, alerts, AI preview)
- `/orders` — Live Order Management (5 order types, split/merge, cancel reason, reprint KOT & bills)
- `/pos` — Cashier POS & Billing Terminal (cart, GST, discounts, split pay, refunds, daily cash reconciliation)
- `/tables` — Interactive Floor Plan (7 statuses, reservations, check-in, transfer, merge, QR code preview)
- `/kds` — Kitchen Display System (5 stations, live timers, priority, item-wise status, mark ready)
- `/waiter` — Waiter / Staff Mobile App (table service, dine-in orders, ready-to-serve live alerts)
- `/menu` — Menu & Recipe BOM Studio (categories, items, Veg/Non-Veg, variants, add-ons, combos, recipes)
- `/inventory` — Inventory, Wastage, Expiry & Stock Movements
- `/suppliers` — Suppliers, Purchase Orders & Material Price Comparison
- `/staff` — Staff Registration, Attendance, Shifts, Salaries, Leaves, Tasks & Activity Logs
- `/crm` — Customer CRM, Loyalty, Coupons, Birthday Offers & Feedback
- `/finance` — Expenses Ledger & Net Profit / P&L Breakdown
- `/reports` — Sales, Category, Item, Inventory, Staff, Payment & Tax Analytics + AI Forecast
- `/smart` — AI Demand Predictor, Smart Inventory Alerts & WhatsApp Automation Hub
- `/super-admin` — SaaS Multi-Tenant Platform Management
- `/customer` — Consumer Web Storefront (Menu, Cart, Reservations, Live Order Tracking, Loyalty & Feedback)
- `/order/qr/[branchId]/[tableId]` — Instant Table QR Smart Ordering Flow
