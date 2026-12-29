# System Architecture Blueprint — Smart Restaurant Management System

## 1. Layered Platform Architecture

```text
+-----------------------------------------------------------------------------------+
| 6 INTERFACES (Next.js 14 App Router + Tailwind CSS + Frosted Glass Floral UI)     |
|  1. Owner/Admin Dashboard   2. Manager Ops    3. Waiter App   4. Kitchen KDS      |
|  5. Consumer & QR Ordering  6. Super Admin SaaS Panel (+ POS, HR, CRM, Finance)   |
+-----------------------------------------+-----------------------------------------+
                                          | HTTPS REST (/api/*) + WebSocket (/ws)
                                          v
+-----------------------------------------------------------------------------------+
| BACKEND CORE (NestJS + TypeScript + JWT + RBAC Guards + Audit Interceptor)        |
|  - Tenant Context Guard (restaurantId + branchId isolation on every query)        |
|  - Modules: Auth, Restaurants/Branches, Menu/Recipes, Tables/Reservations,        |
|    Orders, KDS, Billing/Payments, Inventory/Suppliers, Staff HR, CRM,             |
|    Expenses/Reports, Smart AI/WhatsApp, SaaS Super Admin                          |
+-----------------------------------------+-----------------------------------------+
                                          | Prisma ORM
                                          v
+-----------------------------------------------------------------------------------+
| RELATIONAL DATABASE & STORAGE                                                     |
|  - Local Quickstart: SQLite (`backend/prisma/smart_rms.db`)                       |
|  - Production Scale: PostgreSQL + Redis + Object Storage (`docker-compose.yml`)   |
+-----------------------------------------------------------------------------------+
```

## 2. Signature Visual Design System

The frontend delivers a hospitality-forward aesthetic combining:
- **Layered Frosted Glass Surfaces:** Translucent cards (`backdrop-filter: blur(22px) saturate(160%)`), delicate 1px luminous edges, subtle inner highlights, and crisp typography so dense operational KPIs remain effortlessly readable.
- **Downward-Cascading Floral Porcelain Plates (`FlowerPlatesBackdrop`):** Custom multi-layered botanical ceramic dinner plates, delicate lotus/peony blossoms, herbs, and fine porcelain rims positioned cleanly across the lower/downward canvas and drifting gracefully behind the frosted glass surface — creating an unmistakable fine-dining identity without compromising contrast.

## 3. Repository Directory Structure

```text
restaurant-Management-/
├── README.md
├── FLOW_OF_WORK.md
├── docker-compose.yml
├── run_localhost.ps1
├── documentation/
│   ├── architecture-blueprint.md
│   ├── database-and-rbac.md
│   └── api-and-screens.md
├── backend/
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── test/
│   └── src/
│       ├── main.ts
│       ├── app.module.ts
│       ├── common/          # JWT, RBAC Permissions Guard, Tenant Context, Audit Log
│       ├── prisma/
│       └── modules/
│           ├── auth/
│           ├── restaurants/
│           ├── menu/
│           ├── tables/
│           ├── orders/
│           ├── kds/
│           ├── billing/
│           ├── inventory/
│           ├── suppliers/
│           ├── staff/
│           ├── crm/
│           ├── finance/
│           ├── reports/
│           ├── smart/       # AI sales forecast, smart alerts, WhatsApp simulator
│           ├── saas/        # Super Admin multi-tenant management
│           └── realtime/    # WebSocket live event broadcaster
└── frontend/
    ├── package.json
    └── src/
        ├── app/             # App Router pages for all 6+ interfaces & QR ordering
        ├── components/      # Glass UI primitives, FlowerPlatesBackdrop, domain modules
        └── lib/             # Typed API client, auth session, WebSocket client
```

## 4. Real-Time Event Flow (WebSockets)

- `order.created` → Updates Owner Dashboard, Order Hub, Floor Plan (`WAITING_FOR_ORDER`), and creates KDS Station Tickets.
- `order.status_changed` → Broadcasts to Customer Live Tracker, Waiter App, and Order Board.
- `kds.ticket_updated` → Syncs Kitchen stations (`MAIN_KITCHEN`, `CHINESE`, `PIZZA`, `BEVERAGE`, `DESSERT`); marking Ready emits `waiter.food_ready` notification.
- `table.updated` → Instant floor-plan sync across all active POS & Waiter terminals.
- `inventory.low_stock` → Real-time low-stock & expiry alert banner in Owner/Manager/Inventory consoles.
