# SlotLatch

**Embeddable Booking Widget & Concurrency-Safe Multi-Tenant SaaS**

SlotLatch is an open-source booking engine built with **Next.js (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Three.js**. Designed in the **ChronoVault** visual system, it demonstrates double-booking prevention under concurrency, a 1-line WordPress-ready embed widget, and server-enforced RBAC.

## Key Features

- **Concurrency-Safe Booking Engine (`src/lib/lock-engine.ts`, `src/lib/db.ts`):**
  - **Zero-Config Demo Mode (default when `DATABASE_URL` is unset):** Per-`(tenantId, slotKey)` async `KeyedMutex` serializes concurrent requests, returning `201 Created` to the winner and `409 Conflict` to the conflicting caller.
  - **Optional PostgreSQL / Neon Free Tier:** Set `DATABASE_URL` to use real `BEGIN` / `COMMIT` transactions backed by a partial unique index `UNIQUE (tenant_id, slot_key) WHERE status != 'cancelled'`.
- **3D ChronoVault & Race-Condition Simulator (`/`):** Interactive Three.js dual-ring latch (`LatchVault3D` with CSS 3D fallback) + 1-click **"Simulate 2 Concurrent Users"** firing parallel requests via `Promise.all`.
- **1-Line WordPress Embed (`/embed`, `/widget`, `/widget.js`):** Drop-in `<script src=".../widget.js" data-tenant="demo" data-theme="dark" async></script>` that mounts a responsive, CSS-isolated `<iframe>` with Dark/Light themes.
- **Multi-Tenant RBAC Dashboard (`/dashboard`):** 1-click `Admin` | `Staff` | `Customer` role switcher enforced in both UI and `/api/bookings/[id]` route handlers.

## Getting Started

```bash
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:3000`. No database is required for Demo Mode.

## Verification

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

## Deploy on Vercel ($0/mo Hobby)

1. Import the repository into Vercel.
2. Deploy with no environment variables for Zero-Config Demo Mode, or add `DATABASE_URL` (e.g., Neon Free Tier PostgreSQL) for persistent row-level locking.
