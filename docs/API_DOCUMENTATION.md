# API Contracts

All mutation endpoints require authenticated session, membership/role validation, Zod validation, CSRF-safe cookie handling where relevant, and idempotency keys for financial/quantity-changing actions.

## Market data
- `GET /api/markets/prices?commodityId=&district=&from=&to=` — source-labelled market records; pagination and freshness metadata.
- `GET /api/markets/options?commodityId=&quantity=&grade=&location=` — comparable selling options; no unsupported guarantee.

## Netback
- `POST /api/netback/compare` — validates quantity, unit, price records and itemised costs; returns gross value, cost lines, estimated net, assumptions and warnings. Deterministic server calculation.
- `POST /api/assistant/explain` — sends authorised comparison context to Gemini; returns explanation, trade-offs, missing data and references. Never changes canonical calculations.

## Farmer
- `GET /api/farmer/pledges`
- `POST /api/farmer/pledges` — idempotency key; available quantity and unit validation.
- `PATCH /api/farmer/pledges/:id/cancel` — allowed only before allocation, subject to FPO rules.

## FPO
- `GET /api/fpo/lots`
- `POST /api/fpo/lots`
- `POST /api/fpo/lots/:id/allocate-pledge` — transactional compatibility and quantity check.
- `POST /api/fpo/lots/:id/recalculate-readiness`
- `POST /api/fpo/offers/:id/accept`
- `POST /api/fpo/orders/:id/events` — valid state transition only.
- `POST /api/fpo/orders/:id/weighments`
- `POST /api/fpo/orders/:id/settlements`

## Buyer
- `GET /api/buyer/requirements`
- `POST /api/buyer/requirements`
- `POST /api/buyer/lots/:id/offers`
- `PATCH /api/buyer/offers/:id/withdraw`

## Standard error envelope
`{ "error": { "code": "VALIDATION_ERROR", "message": "Readable message", "details": [] } }`

Use HTTP 400 validation, 401 unauthenticated, 403 forbidden, 404 missing/not visible, 409 conflict/idempotency/invariant, 429 rate limit, 500 unexpected error. Never leak private records through error messages.
