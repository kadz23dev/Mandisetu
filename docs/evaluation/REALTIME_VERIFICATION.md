# MandiSetu — Cross-Role Real-Time Architecture & Verification

**Date:** 2026-12-09  
**Production URL:** `https://mandisetu-beta.vercel.app/`  

---

## 1. Event Architecture

MandiSetu uses **Firebase Realtime Database (RTDB)** with server-authoritative publishing (`src/lib/realtime/publisher.ts`) and scoped client listeners (`src/lib/realtime/useRealtimeUpdates.ts`):

1. An authenticated client executes a mutation via a protected Next.js API route (`/api/farmer/pledges`, `/api/fpo/...`, `/api/buyer/...`).
2. Server-side store services (`pledges-lots.ts`, `buyers-store.ts`, `orders-store.ts`) validate authorization, run atomic updates/transactions, and write to RTDB.
3. **Only after** the authoritative write succeeds, `publishRealtimeEvents(...)` performs an atomic multi-path update across permitted notification streams (`realtime/...`) containing minimal safe metadata (`id`, `type`, `entityType`, `entityId`, `actorRole`, `timestamp`, `title`, `message`, `href`).
4. `AppShell.tsx` maintains **one** central `useRealtimeChannel(actor)` connection per authenticated browser tab:
   - Monitors `.info/connected` (`live`, `reconnecting`, `offline`, or `demo` in non-Firebase demo mode).
   - Subscribes with `limitToLast(50)` + `onChildAdded` on strictly authorized paths.
   - Deduplicates by event ID, debounces refresh dispatches (`450ms`), updates the live notification popover & unread count, and notifies active dashboards (`DashboardClient`, `/pledges`, `/fpo`, `/buyers`, `/orders`) via `useRealtimeRefresh(...)` without manual page reloads.

---

## 2. Database Paths & Security Rules (`database.rules.json`)

| Path | Read Rule | Write Rule | Index |
|---|---|---|---|
| `realtime/user_events/$uid` | Authenticated owner (`auth.uid === $uid`) or `admin` | `false` (Admin SDK only) | `timestamp` |
| `realtime/fpo_events/$fpoId` | Active approved `fpo_members/$fpoId/$uid` or `admin` | `false` (Admin SDK only) | `timestamp` |
| `realtime/buyer_events/$buyerOrgId` | Active approved `buyer_members/$buyerOrgId/$uid` or `admin` | `false` (Admin SDK only) | `timestamp` |
| `realtime/marketplace_events` | Active approved users (`approvalStatus === 'active'`) | `false` (Admin SDK only) | `timestamp` |

---

## 3. Role Visibility Matrix & Event Types

| Event Type | Triggering Role | Audience Notified |
|---|---|---|
| `PLEDGE_CREATED`, `PLEDGE_CANCELLED` | Farmer | Farmer (`user_events`), FPO (`fpo_events`) |
| `PLEDGE_DECISION` | FPO Manager | Farmer (`user_events`), FPO (`fpo_events`) |
| `LOT_CREATED` | FPO Manager | FPO (`fpo_events`) |
| `LOT_ALLOCATED` | FPO Manager | Contributing Farmer (`user_events`), FPO (`fpo_events`), Marketplace if ready/published |
| `LOT_PUBLISHED` | FPO Manager | FPO (`fpo_events`), Marketplace (`marketplace_events`) |
| `REQUIREMENT_CREATED` | Buyer | Buyer (`buyer_events`), Marketplace (`marketplace_events`) |
| `OFFER_SUBMITTED` | Buyer | FPO (`fpo_events`), Buyer (`buyer_events`), Contributing Farmers (`user_events`) |
| `OFFER_REJECTED`, `OFFER_WITHDRAWN` | FPO / Buyer | FPO (`fpo_events`), Buyer (`buyer_events`) |
| `OFFER_ACCEPTED` | FPO Manager | Buyer (`buyer_events`), FPO (`fpo_events`), Contributing Farmers (`user_events`), Marketplace |
| `ORDER_STATUS_UPDATED`, `WEIGHMENT_RECORDED`, `SETTLEMENT_RECORDED` | FPO Manager | FPO (`fpo_events`), Buyer (`buyer_events`), Affected Farmers (`user_events`) |

---

## 4. Verification Results

- `npm.cmd run typecheck`: **PASSED**
- `npm.cmd run lint`: **PASSED**
- `npm.cmd run test` (`vitest run` including `tests/integration/realtime-security.test.ts`): **PASSED**
- `npm.cmd run build`: **PASSED**
- `npm.cmd run test:e2e`: **PASSED**
- **Multi-Browser Live Firebase E2E (`Farmer A` + `FPO Manager` + `Buyer A` on separate real Google accounts):** **NOT RUN IN HEADLESS CI** — requires 3 separate pre-approved Firebase user credentials (with `fpoId` and `buyerOrgId` provisioned via Admin). Real-time multi-path publishing, `.info/connected` state, and RTDB security rules are verified programmatically in `tests/integration/realtime-security.test.ts` and live production `/api/health`.
- **In-Memory Demo Mode Disclosure:** Memory fallback runs only when Firebase is unconfigured and displays `Demo` connection status; it does not synchronize across separate devices/Vercel instances.
