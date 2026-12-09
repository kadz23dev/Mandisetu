# Implementation Plan

## Phase 0 — Foundation
- Next.js, TypeScript strict, Tailwind, Zod, Supabase SSR.
- ESLint, Vitest, Playwright, axe-core.
- `.env.example`, `.gitignore`, CI checks.
- Locale framework for en/hi/mr.

## Phase 1 — Data and access control
- Supabase migrations for profiles, organizations, memberships, commodities, market prices.
- Auth and role/membership helpers.
- RLS policies and cross-tenant tests.
- Seed clearly labelled synthetic demo data.

## Phase 2 — Netback intelligence
- Market data adapter and provenance display.
- Unit conversion service.
- Itemised cost model and deterministic calculator.
- Comparison UI and tests.

## Phase 3 — Collective lot engine
- Farmer pledge flow.
- FPO lot creation.
- Compatibility evaluator.
- Transactional allocation with row locks and idempotency.
- Readiness dashboard and tests.

## Phase 4 — Buyer and transaction workflow
- Buyer profile/review status.
- Buyer demand and offers.
- Offer comparison and acceptance.
- Order events, weighment, settlement ledger.

## Phase 5 — Gemini and multilingual experience
- Server-side Gemini explanation endpoint.
- Strict structured context and output schema.
- Grounding references and safety fallbacks.
- Translate core workflows to Marathi/Hindi/English.

## Phase 6 — QA and deployment
- Unit/integration/E2E/security/accessibility tests.
- Production build.
- Public GitHub repository with one `main` branch and size under 10 MB if event rules require it.
- Vercel deploy, Supabase production configuration, smoke test.
- README and evaluation evidence.

## Time-constrained fallback
If time is extremely limited, deliver one polished pilot geography and commodity. Preserve full journey with synthetic clearly labelled data rather than fake live integration. Core demo: market comparison → netback → three farmer pledges → FPO lot readiness → buyer offer → order tracking → settlement. Do not claim real transactions or live data without verification.
