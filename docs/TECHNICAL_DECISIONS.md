# Technical Decisions

- TD-01: Use Next.js App Router + TypeScript; server routes for mutations and Gemini calls.
- TD-02: Supabase Auth + PostgreSQL RLS for real multi-role mode.
- TD-03: Demo mode must be clearly labelled and use synthetic records only.
- TD-04: Price provenance is mandatory: provider, market, commodity, unit, observation date, retrieval date.
- TD-05: Netback arithmetic is deterministic application/domain logic; Gemini only explains.
- TD-06: Money uses integer paise or PostgreSQL NUMERIC; never JS floating-point as canonical persisted money.
- TD-07: Unit conversion is explicit; do not compare unlike units.
- TD-08: Collective lot compatibility checks commodity, variety, grade, harvest window, unit, quantity and pickup/logistics.
- TD-09: Pledge allocation is transactional, locked, idempotent and cannot exceed available quantity.
- TD-10: Buyer status uses precise labels; platform review is not government verification.
- TD-11: Order events are append-only; settlement adjustments are auditable.
- TD-12: No platform payment execution in MVP; payment references/status are informational.
- TD-13: Locales: Marathi, Hindi, English; preserve form state during locale switch.
- TD-14: Never present estimates or AI recommendations as guaranteed outcomes.
- TD-15: External data adapters must be verified for API availability, terms, quotas and freshness before claimed live use.
