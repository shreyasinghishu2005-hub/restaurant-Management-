# Database Schema & RBAC Permission Matrix

## 1. Multi-Tenant & Multi-Branch Isolation Strategy

Every operational record carries `restaurantId` (and `branchId` where branch-scoped) enforced at the service/guard layer so:
- Multiple independent restaurants can run on the same SaaS platform (`SuperAdmin`).
- One restaurant brand can operate multiple branches (`Branch`) with consolidated owner reporting and isolated branch operations.

## 2. Relational Tables (30+ Models)

| Group | Tables |
|-------|--------|
| **Tenancy & Auth** | `restaurants`, `branches`, `users`, `roles`, `permissions`, `user_roles`, `role_permissions`, `audit_logs`, `notifications` |
| **SaaS Platform** | `subscriptions`, `saas_payments`, `support_tickets` |
| **Floor & Guests** | `tables`, `reservations`, `customers`, `coupons`, `feedback` |
| **Menu & Recipe BOM** | `categories`, `menu_items`, `menu_variants`, `menu_addons`, `combos`, `recipes`, `ingredients`, `recipe_items` |
| **Orders & KDS** | `orders`, `order_items`, `kitchen_tickets` |
| **Billing & Finance** | `payments`, `invoices`, `cash_reconciliations`, `expenses` |
| **Stock & Supply Chain** | `inventory`, `stock_movements`, `suppliers`, `purchase_orders`, `purchase_order_items` |
| **Staff HR** | `employees`, `attendances`, `shifts`, `leaves`, `staff_tasks` |
| **Automation** | `whatsapp_logs` |

## 3. Role-Based Access Control (RBAC)

| Role | Dashboard | Orders/POS | Tables | KDS | Menu/BOM | Inventory/PO | Staff HR/Salary | CRM | Finance/P&L | Reports | SaaS Admin |
|------|-----------|------------|--------|-----|----------|--------------|-----------------|-----|-------------|---------|------------|
| **SUPER_ADMIN** | Platform | View | View | View | View | View | View | View | SaaS Billing | Platform | **Full** |
| **OWNER** | **Full** | **Full** | **Full** | **Full** | **Full + Pricing** | **Full** | **Full** | **Full** | **Full** | **Full** | No |
| **ADMIN** | **Full** | **Full** | **Full** | **Full** | **Full + Pricing** | **Full** | **Full** | **Full** | **Full** | **Full** | No |
| **MANAGER** | Ops | **Full** | **Full** | **Full** | Edit + Pricing | Approve/View | Shifts/Leaves | **Full** | View Summary | **Full** | No |
| **CASHIER** | POS | **Billing/POS** | Status | View | Read | Read | Self Clock-in | Lookup/Points | Reconciliation | Shift Cash | No |
| **WAITER** | Waiter App | **Dine-in/QR** | **Floor/Check-in** | Read Ready | Read | **Denied** | **Denied** | Basic | **Denied** | **Denied** | No |
| **CHEF** | KDS | Read | Read | **Full KDS** | Availability | Wastage | Self Clock-in | **Denied** | **Denied** | **Denied** | No |
| **INVENTORY_MANAGER** | Stock | Read | **Denied** | **Denied** | Recipes Read | **Full** | Self Clock-in | **Denied** | Expense Read | Consumption | No |
| **DELIVERY_STAFF** | Delivery | Delivery Status | **Denied** | Read | Read | **Denied** | Self Clock-in | Delivery Phone | **Denied** | **Denied** | No |
| **CUSTOMER** | Consumer App | Own Orders | Reserve/QR | Track | Browse | **Denied** | **Denied** | Own Profile | Own Invoices | **Denied** | No |

> **Security Enforcement:** Waiters, Chefs, and Customers attempting to hit `/api/staff/salaries`, `/api/finance/pnl`, or `/api/saas/*` receive `403 Forbidden`, logged in `audit_logs`.
