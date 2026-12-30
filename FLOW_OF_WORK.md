# Flow of Work — Smart Restaurant Management System

This document captures both:
1. **End-to-End Operational Flow of Work** inside the live Smart RMS platform.
2. **Sequential Engineering Flow of Work** committed task-by-task to GitHub.

---

## Part 1: End-to-End Operational Flow of Work

```mermaid
flowchart TD
    A["Customer (QR Scan / Website) or Waiter / Cashier POS"] --> B["Order Management Engine<br/>Dine-In · Takeaway · Delivery · Online · QR"]
    B --> C["Payment & Confirmation<br/>Cash · UPI · Card · Online · Split Pay"]
    B --> D["Kitchen Display System (KDS)<br/>Main · Chinese · Pizza · Beverage · Dessert"]
    D --> E["Prep Timer & Item-Wise Cooking<br/>Recipe BOM Auto-Deduction Triggered"]
    E --> F["Mark Ready to Serve<br/>WebSocket Alert → Waiter & Customer Tracker"]
    F --> G["Order Completed & GST Invoice<br/>Loyalty Points Awarded · WhatsApp Bill Sent"]
    E --> H["Inventory & Stock Ledger<br/>Stock Movements · Expiry · Wastage"]
    H --> I["Smart Low-Stock & Wastage Alerts"]
    I --> J["Supplier Purchase Orders & Price Comparison"]
    G --> K["Expense, Net Profit & Analytics Dashboard<br/>AI Sales Prediction & Multi-Branch KPIs"]
```

### Role Isolation & Access Flow
- **Super Admin:** Onboards restaurant tenants, configures monthly/yearly SaaS subscriptions, monitors usage & support tickets.
- **Owner / Admin:** Full single- or multi-branch control, dynamic pricing authorization, P&L, payroll, AI demand forecasting, and WhatsApp automation.
- **Manager:** Oversees live orders, floor tables, staff shifts/attendance, stock approvals, and operational analytics.
- **Waiter:** Sees floor plan, table statuses, check-in/transfer/merge, order placement, and KDS ready alerts — blocked from salaries and financial reports via RBAC.
- **Chef (KDS):** Sees station-routed KOT tickets with live countdown/elapsed timers and item-level ready controls.
- **Cashier (POS):** Handles fast billing, GST, discounts, split payments, refunds, and daily cash reconciliation.
- **Inventory Manager:** Controls raw materials, stock-in/out, wastage, expiry alerts, suppliers, and purchase orders.
- **Customer / Consumer:** Scans table QR or logs into web storefront to browse menu, customize variants/add-ons, reserve tables, pay, earn loyalty points, and track food live.

---

## Part 2: Task-by-Task GitHub Engineering Flow

Each phase is built, verified, and committed sequentially to `shreyasinghishu2005-hub/restaurant-Management-`:

| Step | Task Name | Scope & Deliverables | Status |
|------|-----------|----------------------|--------|
| **Step 1** | Architecture Blueprint & Flow of Work | Repo initialization, `README.md`, `FLOW_OF_WORK.md`, `documentation/*`, `docker-compose.yml` | Completed |
| **Step 2** | Database Schema, Multi-Tenant Auth & RBAC | Prisma schema (30+ tables with `restaurantId`/`branchId` isolation), JWT auth, 9-role + Customer RBAC, Audit Interceptor, realistic seed | Completed |
| **Step 3** | Menu, Tables, QR & Order Lifecycle + WebSockets | Categories/items/variants/add-ons/combos, floor plan (7 statuses, transfer/merge/QR), 5 order types, split/merge orders, live WebSocket gateway | Completed |
| **Step 4** | KDS, Billing/GST, Recipe BOM Auto-Deduction & Suppliers | Station KDS tickets, GST invoices, split payments, refunds, daily cash reconciliation, automatic recipe BOM stock deduction, POs & price compare | Completed |
| **Step 5** | Staff HR, CRM, Finance P&L, Reports, AI & SaaS Panel | Attendance/shifts/salary/leaves/tasks, CRM loyalty/coupons/feedback, expenses & Net Profit P&L, AI forecast, WhatsApp simulator, Super Admin SaaS + Jest tests | Completed |
| **Step 6** | Glassmorphism Floral-Plate UI & Customer Portal | Signature frosted glass + downward flower-plates backdrop (`FlowerPlatesBackdrop`), unified auth, consumer website & table QR ordering flow | Completed |
| **Step 7** | All Operational & SaaS Dashboards | Owner/Admin, Manager, Waiter, KDS, Cashier POS, Menu/BOM, Inventory/Suppliers, Staff HR, CRM, Finance/Reports, Super Admin panels | Completed |
| **Step 8** | End-to-End Verification & Local Launcher | Automated API/RBAC/BOM tests, `next build`, live UI verification, `run_localhost.ps1` | In Progress |
