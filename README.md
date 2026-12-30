# Smart Restaurant Management System (Smart RMS)

A centralized, multi-tenant, multi-branch **Restaurant Management ERP, POS, Kitchen Display (KDS), Inventory BOM, CRM, AI Forecasting & Consumer Ordering Platform** built with **Next.js, Tailwind CSS, NestJS, Prisma, and WebSockets**.

> **Signature Visual Aesthetic:** Layered **Frosted Glassmorphism** panels floating above **Downward-Cascading Floral Porcelain Plates** (`FlowerPlatesBackdrop`) — blending warm botanical hospitality craft with real-time operational clarity.

---

## 1. Six Major Interfaces

| # | Interface | Route | Primary Users | Key Capabilities |
|---|-----------|-------|---------------|------------------|
| 1 | **Admin / Owner Dashboard** | `/dashboard` | Owner, Admin | 12 live KPIs, Quick Actions, Multi-branch switch, Profit/Expenses, AI Forecast, WhatsApp Hub |
| 2 | **Manager Operations** | `/dashboard` · `/reports` | Manager | Orders, floor plan, staff shifts & attendance, inventory alerts, P&L & category analytics |
| 3 | **Waiter / Staff App** | `/waiter` · `/tables` | Waiter, Staff | Interactive floor plan, 7 table statuses, check-in/transfer/merge, KOT & ready alerts *(RBAC hides salary & P&L)* |
| 4 | **Kitchen Display System (KDS)** | `/kds` | Chef, Station Cooks | Live KOT tickets by station (Main, Chinese, Pizza, Beverage, Dessert), priority, prep timer, item ready trigger |
| 5 | **Customer Website & QR App** | `/customer` · `/order/qr/[branchId]/[tableId]` | Consumer / Guest | Menu browsing (Veg/Non-Veg, variants, add-ons, combos), QR table ordering, cart, UPI/Card/Cash, live tracker, loyalty |
| 6 | **Super Admin SaaS Panel** | `/super-admin` | Platform Super Admin | Multi-tenant onboarding, activate/deactivate restaurants, monthly/yearly subscriptions, usage & support tickets |

Plus dedicated operational consoles for **Cashier POS & Billing** (`/pos`), **Order Hub** (`/orders`), **Menu & Recipe BOM Studio** (`/menu`), **Inventory & Suppliers** (`/inventory`, `/suppliers`), **Staff HR** (`/staff`), **Customer CRM** (`/crm`), **Expenses & P&L** (`/finance`), and **Analytics Reports** (`/reports`).

---

## 2. Complete Module Architecture (A – L + Smart + SaaS)

- **A. Owner / Admin Dashboard:** Today's sales, total/pending/completed orders, active/available tables, total customers, today's expenses, estimated profit, best-selling items, low-stock alerts, staff attendance + quick actions.
- **B. Order Management System:** Dine-in, Takeaway, Home Delivery, Online, and QR Ordering; full lifecycle (`NEW` → `ACCEPTED` → `SENT_TO_KOT` → `PREPARING` → `READY_TO_SERVE` → `COMPLETED` / `CANCELLED`), split/merge orders, discounts, cancellation reasons, KOT & bill reprint logs.
- **C. Table Management System:** Interactive floor plan with 7 statuses (`AVAILABLE`, `OCCUPIED`, `RESERVED`, `WAITING_FOR_ORDER`, `FOOD_PREPARING`, `BILLING_PENDING`, `CLEANING`), seating capacity, reservations, check-in, transfer, merge, and unique scannable QR codes per table.
- **D. Kitchen Display System (KDS):** Real-time WebSocket tickets, 5 prep stations, priority tags, elapsed prep timer, item-wise status, automatic waiter notifications when food is ready.
- **E. Menu Management System:** Categories, items, images, Veg/Non-Veg tags, variants, add-ons, combos, seasonal items, availability toggle, authorized dynamic pricing.
- **F. Inventory & Recipe BOM:** Raw material management, stock-in/out, expiry & wastage tracking, low-stock alerts, and **automatic ingredient deduction from Recipe/BOM** (e.g., selling 1 Paneer Tikka deducts 200g Paneer, 50g Capsicum, 50g Onion, 20ml Oil, 10g Spices).
- **G. Staff & Employee Management:** Employee IDs, roles, attendance check-in/out, shifts, salaries, leaves, tasks, performance metrics, and activity audit logs.
- **H. Billing & Payment Management:** Auto GST calculation (CGST/SGST), discounts, Cash/UPI/Card/Online payments, split payments, refunds, invoice generation, daily cash reconciliation.
- **I. Customer Management (CRM):** Profiles, order history, favorites, feedback & ratings, loyalty points, membership tiers, coupons, birthday offers, segmentation.
- **J. Supplier & Purchase Management:** Suppliers, purchase orders, invoices, delivery tracking, payment status, material price comparison.
- **K. Expense & Profit Management:** Salaries, utilities, rent, raw material purchases, maintenance, delivery, marketing, and accurate `Net Profit = Revenue - Discounts - Refunds - Taxes - Food Cost - Operating Expenses`.
- **L. Reports & Analytics:** Daily/weekly/monthly/annual sales, category/item revenue, P&L, inventory consumption, staff performance, customer retention, payment & tax reports.
- **Smart Platform Features:** QR Smart Ordering, AI-Based Sales & Restock Prediction, Smart Expiry/Wastage Alerts, WhatsApp Automation Simulator & Logs, and Multi-Branch Comparison.

---

## 3. Flow of Work & Development Phases

See [FLOW_OF_WORK.md](./FLOW_OF_WORK.md) for the complete operational workflow and the sequential task-by-task GitHub build timeline.

---

## 4. Architecture & Database Documentation

- [System Architecture Blueprint](./documentation/architecture-blueprint.md)
- [Database Schema & RBAC Matrix](./documentation/database-and-rbac.md)
- [API Contracts & Screen Inventory](./documentation/api-and-screens.md)

---

## 5. Quick Start (Local Development)

### Windows One-Command Launch
```powershell
.\run_localhost.ps1
```
- **Frontend UI:** `http://127.0.0.1:3001`
- **Backend API:** `http://127.0.0.1:4001/api`
- **API Docs (Swagger):** `http://127.0.0.1:4001/api/docs`

### Docker Production Stack (PostgreSQL + Redis)
```bash
docker compose up --build
```

---

## 6. Demo Accounts (Password: `password123`)

| Role | Email | Default Workspace |
|------|-------|-------------------|
| **Owner** | `owner@petalandplate.in` | `/dashboard` |
| **Admin** | `admin@petalandplate.in` | `/dashboard` |
| **Manager** | `manager@petalandplate.in` | `/dashboard` |
| **Cashier (POS)** | `cashier@petalandplate.in` | `/pos` |
| **Waiter / Staff** | `waiter@petalandplate.in` | `/waiter` |
| **Chef (KDS)** | `chef@petalandplate.in` | `/kds` |
| **Inventory Manager** | `inventory@petalandplate.in` | `/inventory` |
| **Delivery Staff** | `delivery@petalandplate.in` | `/orders` |
| **Consumer / Customer** | `customer@petalandplate.in` | `/customer` |
| **SaaS Super Admin** | `superadmin@smartrms.io` | `/super-admin` |
