# MandiSetu — Independent Code Audit & Final Gap Analysis

**Repository:** `https://github.com/shivendrabhapkar/Mandisetu`  
**Audit Date:** 2026-12-09  
**Baseline Score Reported:** 94.33 / 100 (Code Quality: 88, Security: 99, Efficiency: 100, Testing: 96, Accessibility: 98, Problem Statement Alignment: 94)

---

## 1. Code Quality (Baseline: 88 — Primary Remediation Priority)
1. **Current Implementation:** Pure domain layer (`src/domain/*`), strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), Zod schemas on APIs.
2. **Actual Identified Weaknesses:**
   - Monolithic files exceeding maintainable component/module boundaries: `src/lib/store/buyers-orders.ts` (1,119 lines), `src/app/login/page.tsx` (897 lines), `src/app/buyers/page.tsx` (682 lines), `src/app/fpo/page.tsx` (667 lines), `src/lib/store/pledges-lots.ts` (625 lines).
   - Repeated RTDB-vs-MemoryStore branching boilerplate in store modules.
   - Domain calculation functions lack explicit time/space complexity docstrings.
3. **Root Cause:** Rapid feature iteration appended new buyer/order/auth methods into single files instead of splitting cohesive modules (`buyers-store.ts`, `orders-store.ts`, `LoginOverlay.tsx`, `BuyerOffersPanel.tsx`, etc.).
4. **Required Correction:** Split `buyers-orders.ts` into cohesive `buyers-store.ts` and `orders-store.ts` modules (re-exported cleanly from `repository.ts`); extract modular subcomponents from `login/page.tsx`; document Big-O time/space complexity on key domain algorithms (`netback.ts`, `collective-lot.ts`, `settlement.ts`).
5. **Relevant Source Files:** `src/lib/store/buyers-orders.ts`, `src/app/login/page.tsx`, `src/domain/netback.ts`, `src/domain/collective-lot.ts`, `src/domain/settlement.ts`.
6. **Automated Verification:** `npm run typecheck`, `npm run lint` (0 warnings/errors), `npm run build`, `npm run test`.
7. **Remaining Limitations:** Large i18n dictionary (`src/lib/i18n/translations.ts`, 663 lines) and static seed fixtures (`seed-data.ts`, 787 lines) are intentionally data-dense.

## 2. Security (Baseline: 99)
1. **Current Implementation:** Server-verified Firebase Admin ID tokens & HttpOnly session cookies (`auth-guard.ts`), centralized RBAC (`permissions.ts`, `route-helpers.ts`), pending FPO/Buyer approval workflow, locked RTDB rules (`database.rules.json`), same-origin CSRF checks, sliding-window rate limits, bounded idempotency, prompt sanitization, CSP/COOP headers.
2. **Actual Identified Weaknesses:**
   - No dedicated automated adversarial test file verifying all 10 attack scenarios (role escalation, self-approval, admin grant, cross-FPO, cross-buyer, unauthenticated mutations, duplicate allocation, Zod bypass, client RTDB tampering defense, AI prompt injection).
   - `npm audit --audit-level=high` reports 18 upstream/transitive advisories in `firebase`, `firebase-admin`, `next`, `vitest`, and `zod`.
3. **Root Cause:** Adversarial tests were distributed or partial; upstream SDK transitive advisories require breaking major upgrades.
4. **Required Correction:** Add `tests/integration/adversarial-security.test.ts` testing all 10 adversarial vectors against actual route/store handlers and schemas; verify zero secret leakage.
5. **Relevant Source Files:** `src/lib/security/auth-guard.ts`, `src/lib/security/permissions.ts`, `src/lib/security/route-helpers.ts`, `database.rules.json`, `src/app/api/auth/session/route.ts`, `src/app/api/account/profile/route.ts`, `src/app/api/admin/approvals/route.ts`.
6. **Automated Verification:** `tests/integration/adversarial-security.test.ts`, `tests/integration/rbac-workflows.test.ts`, `npm run audit:deps`.
7. **Remaining Limitations:** Live Firebase Emulator RTDB rule execution requires Firebase Emulator Suite; `npm audit` upstream transitive advisories remain unless breaking SDK upgrades are applied.

## 3. Efficiency (Baseline: 100)
1. **Current Implementation:** Integer-paise arithmetic, single-pass `Map` pre-grouping ($O(L+P+A)$ and $O(O+E+W+S)$), 15-min TTL market reference cache (`src/lib/market-data/adapter.ts`), RTDB `.indexOn` indexes, paginated `/api/markets/prices`.
2. **Actual Identified Weaknesses:** Multi-user live RTDB latency profiling at scale is unrun.
3. **Required Correction:** Preserve all $O(n)$ single-pass and $O(n \log n)$ sort paths and document complexity guarantees cleanly.
4. **Relevant Source Files:** `src/domain/netback.ts`, `src/domain/collective-lot.ts`, `src/domain/settlement.ts`, `src/lib/store/pledges-lots.ts`, `src/app/orders/page.tsx`.
5. **Automated Verification:** `npm run build` bundle trace + unit/integration test suite.
6. **Remaining Limitations:** Scale load testing on production Firebase RTDB not executed.

## 4. Testing (Baseline: 96)
1. **Current Implementation:** 8 Vitest files (33 tests) + 3 Playwright E2E/axe tests.
2. **Actual Identified Weaknesses:**
   - Missing unit edge cases: negative netback realisation, partial pledge allocation & released quantity, offer expiry validation, invalid order transition, duplicate order/settlement event rejection, and settlement remainder rounding across uneven farmer weights.
   - Adversarial security test coverage not consolidated into explicit attack test cases.
3. **Root Cause:** Initial unit suites focused on happy-path & core constraints rather than full boundary matrices.
4. **Required Correction:** Expand `tests/unit/` and `tests/integration/adversarial-security.test.ts` to cover every Phase 5 scenario.
5. **Relevant Source Files:** `tests/unit/netback.test.ts`, `tests/unit/collective-lot.test.ts`, `tests/unit/orders-settlement.test.ts`, `tests/integration/adversarial-security.test.ts`, `tests/e2e/mandisetu.spec.ts`.
6. **Automated Verification:** `npm run test`, `npm run test:e2e`.
7. **Remaining Limitations:** Live authenticated Firebase Google OAuth popup cannot be automated in headless CI without real test user credentials.

## 5. Accessibility (Baseline: 98)
1. **Current Implementation:** 11 languages (`mr`, `hi`, `en` + 8 more) preserving form state, voice typing/TTS, semantic landmarks, `axe-core` WCAG 2.1 AA passing on 12 routes, `inert` + `prefers-reduced-motion` on `/login`.
2. **Actual Identified Weaknesses:**
   - Global focus-visible ring consistency across custom buttons/inputs can be reinforced in `globals.css`.
   - Some secondary labels on `/login`, `/buyers`, and `/orders` remain in English when Marathi/Hindi is selected.
3. **Root Cause:** Secondary workspace sub-labels were added rapidly without central `globals.css` `:focus-visible` enforcement and localized strings.
4. **Required Correction:** Add global `:focus-visible` WCAG 2.2 AA outline styling in `src/app/globals.css`, verify heading hierarchy and `aria-live` regions, and rerun `@axe-core/playwright` across all 12 routes.
5. **Relevant Source Files:** `src/app/globals.css`, `src/app/login/page.tsx`, `src/app/orders/page.tsx`, `src/app/buyers/page.tsx`.
6. **Automated Verification:** `npx playwright test` (`@axe-core/playwright` WCAG 2.0/2.1/2.2 A+AA tags).
7. **Remaining Limitations:** Browser Web Speech API voice recognition varies by browser/OS language pack availability.

## 6. Problem Statement Alignment — PS 2 (Baseline: 94)
1. **Current Implementation:** End-to-end Market Intelligence → Netback Ranking → FPO Collective Lot Readiness → Reviewed Buyer Connectivity → Order & Settlement Tracking → Grounded Gemini AI Advisor.
2. **Actual Identified Weaknesses:**
   - `/orders` UI lacked an interactive FPO Weighment Recording form (API `/api/fpo/orders/[id]/weighments` existed, but UI relied on fallback weighments or direct API calls).
   - `/buyers` UI lacked an interactive Buyer Business Profile editor (API `PATCH /api/buyer/profile` existed, but wasn't wired into `/buyers` UI).
   - `liveMarketDataConfigured: false` on Vercel because `DATA_GOV_API_KEY` is not set (synthetic demo records used cleanly).
3. **Root Cause:** Backend APIs were implemented faster than the secondary UI forms on `/buyers` and `/orders`.
4. **Required Correction:** Wire interactive Weighment Recording form into `/orders` (for FPO Manager) and Buyer Business Profile form into `/buyers` (for approved Buyers), keeping all demo vs official price distinctions transparent.
5. **Relevant Source Files:** `src/app/orders/page.tsx`, `src/app/buyers/page.tsx`, `src/lib/market-data/adapter.ts`.
6. **Automated Verification:** `npm run build`, `npm run test`, `npx playwright test`.
7. **Remaining Limitations:** Live AGMARKNET API connectivity requires `DATA_GOV_API_KEY` provisioned in Vercel environment variables.
