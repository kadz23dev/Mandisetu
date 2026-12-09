# Database Schema & Security Rules (Firebase Realtime Database)

MandiSetu uses **Firebase Realtime Database (RTDB)** with strict rules defined in `database.rules.json` and typed models in `src/domain/types.ts`.

## RTDB Top-Level Paths & Indexes
- `users/{uid}` — Profile, authoritative `role` (`farmer|fpo_manager|buyer|admin`), `fpoId`, `buyerOrgId`, `preferredLocale`. Protected so users cannot self-escalate to `admin`.
- `fpo_members/{fpoId}/{uid}` — Authoritative FPO membership map.
- `buyer_members/{orgId}/{uid}` — Authoritative buyer organization membership map.
- `market_prices/{recordId}` — Indexed on `["commodityId", "district", "observedOn", "sourceType"]`. Public read-only reference prices; admin-only write; enforces `minPricePaise <= modalPricePaise <= maxPricePaise`.
- `farmer_pledges/{pledgeId}` — Indexed on `["farmerUserId", "fpoId", "commodityId", "status"]`. Readable ONLY by owning farmer, assigned FPO manager, or admin (never buyers). Enforces `availableQuantity > 0` and `0 <= allocatedQuantity <= availableQuantity`.
- `collective_lots/{lotId}` — Indexed on `["fpoId", "commodityId", "status"]`. Buyers see only `ready`/`offered`/`matched` lots without farmer PII.
- `lot_allocations/{allocId}` — Indexed on `["lotId", "pledgeId", "farmerUserId"]`. Created inside atomic RTDB transactions.
- `buyer_profiles/{orgId}` — `reviewStatus` (`unreviewed|documents_submitted|platform_reviewed|rejected|suspended`) writable ONLY by `admin`.
- `buyer_requirements/{reqId}` & `buyer_offers/{offerId}` — Indexed on `["lotId", "buyerOrgId", "status"]`.
- `sales_orders/{orderId}`, `order_events/{orderId}/{eventId}`, `weighments/{orderId}/{weighmentId}`, `settlement_entries/{orderId}/{entryId}`, `audit_events/{eventId}` — `order_events` and `audit_events` are strictly append-only (`!data.exists()`).
- `idempotency/{uid}/{key}` — Prevents duplicate state-changing mutations.

## Monetary & Quantity Precision
- All monetary values are stored and calculated in **integer paise** (`1 INR = 100 paise`) to prevent floating-point drift.
- Farmer payout allocation uses the Hamilton largest-remainder method (`allocateProportionalPaise`) so shares sum to the exact total paise.
