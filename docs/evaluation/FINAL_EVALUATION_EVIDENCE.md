# MandiSetu — Final Evaluation Evidence

**Repository:** `https://github.com/shivendrabhapkar/Mandisetu`  
**Production URL:** `https://mandisetu-beta.vercel.app/`  
**Evaluation Date:** 2026-12-09  

> Per evaluation guidelines, this document records verified engineering evidence (`PASSED` / `FAILED` / `NOT RUN` / `BLOCKED`) without assigning self-generated numerical scores. The external Hack2skill evaluator determines the official final score.

---

## 1. Code Quality
- **Previous Weakness:** Monolithic store (`buyers-orders.ts`) and oversized UI page (`src/app/buyers/page.tsx` at 1,456 lines), missing explicit Big-O complexity documentation on domain services, and raw catch block in `api/auth/session/route.ts`.
- **Actual Code Change:**
  - Split `buyers-orders.ts` into `src/lib/store/orders-store.ts` and `src/lib/store/buyers-store.ts` re-exported from `src/lib/store/repository.ts`.
  - Extracted reusable components `src/components/buyers/BuyerDashboardOverview.tsx` and `src/components/buyers/BuyerBrowseLots.tsx`, reducing `src/app/buyers/page.tsx` by ~460 lines.
  - Added Big-O time/space complexity docstrings to `src/domain/netback.ts`, `src/domain/collective-lot.ts`, `src/domain/settlement.ts`, and `src/domain/gemini-schema.ts`.
  - Separated `verify_id_token`, `rtdb_profile`, and `create_session_cookie` stages in `src/app/api/auth/session/route.ts` and omitted `undefined` nested RTDB properties.
- **Relevant Source Files:** `src/app/buyers/page.tsx`, `src/components/buyers/BuyerDashboardOverview.tsx`, `src/components/buyers/BuyerBrowseLots.tsx`, `src/lib/store/orders-store.ts`, `src/lib/store/buyers-store.ts`, `src/domain/netback.ts`, `src/domain/collective-lot.ts`, `src/domain/settlement.ts`.
- **Tests Executed:** `npm run typecheck`, `npm run lint`, `npm run build` — **PASSED** (0 TypeScript errors, 0 ESLint errors/warnings, 0 `: any` in `src/`).
- **Remaining Limitations:** `src/app/fpo/page.tsx` (1,005 lines) and `src/app/login/page.tsx` (954 lines) remain larger single-file UI modules.

---

## 2. Security
- **Previous Weakness:** Broad `catch` in `api/auth/session/route.ts` masked RTDB/cookie failures as invalid tokens; `sanitizeUserText` did not strip HTML `<script>` tags; adversarial attack vectors were not consolidated into a single suite.
- **Actual Code Change:**
  - Separated token verification (`401`), RTDB profile (`500`), and session cookie (`500`) error handling with safe stage/code server logging and `getFirebaseProjectMismatch()` check in `src/lib/firebase/admin.ts`.
  - Added `<[^>]*>` tag stripping in `src/lib/security/sanitize.ts`.
  - Added `tests/integration/adversarial-security.test.ts` testing privilege escalation, buyer self-approval, admin grant prevention, cross-FPO isolation, cross-buyer isolation, unauthenticated mutation rejection, concurrent duplicate pledge allocation, RTDB rules verification, and prompt-injection/XSS rejection.
- **Relevant Source Files:** `src/app/api/auth/session/route.ts`, `src/lib/firebase/admin.ts`, `src/lib/security/permissions.ts`, `src/lib/security/auth-guard.ts`, `src/lib/security/sanitize.ts`, `database.rules.json`.
- **Tests Executed:** `tests/integration/adversarial-security.test.ts` (7/7 **PASSED**), `tests/integration/rbac-workflows.test.ts` (4/4 **PASSED**), `tests/integration/security-and-workflow.test.ts` (7/7 **PASSED**), tracked repo secret scan (**PASSED** — 0 matches), `npm run audit:deps` (**FLAGGED** — 18 upstream transitive advisories requiring major breaking upgrades).
- **Remaining Limitations:** Live Firebase Emulator RTDB rules suite: **NOT RUN**; upstream `npm audit` advisories require breaking major SDK upgrades (`next@16`, `firebase-admin@14`, `vitest@5`, `zod@4`).

---

## 3. Efficiency
- **Previous Weakness:** Complexity guarantees were undocumented on domain algorithms; live RTDB multi-user scale latency was unprofiled.
- **Actual Code Change:** Preserved single-pass $O(n)$ `Map` grouping (`O(L+P+A)`, `O(O+E+W+S)`), 15-minute TTL market reference caching (`src/lib/market-data/adapter.ts`), RTDB `.indexOn` indexes, and eliminated keystroke auto-fetching on `/advisor` (`src/app/advisor/page.tsx`).
- **Relevant Source Files:** `src/domain/netback.ts`, `src/domain/collective-lot.ts`, `src/domain/settlement.ts`, `src/lib/market-data/adapter.ts`, `src/app/advisor/page.tsx`.
- **Tests Executed:** `npm run build` (`First Load JS shared by all: 103 kB`), `vitest run` (~1.7s total).
- **Remaining Limitations:** Multi-user production Firebase RTDB load testing: **NOT RUN**.

---

## 4. Testing
- **Previous Weakness:** Missing unit edge cases for negative netback, `tonne` conversion, partial/released pledges, 3-farmer uneven Hamilton settlement rounding, 10-query Gemini routing, and keyboard navigation E2E.
- **Actual Code Change:** Expanded `tests/unit/netback.test.ts`, `tests/unit/collective-lot.test.ts`, `tests/unit/orders-settlement.test.ts`, `tests/unit/gemini-schema.test.ts`, `tests/integration/adversarial-security.test.ts`, and `tests/e2e/mandisetu.spec.ts`.
- **Tests Executed:**
  - `npm run typecheck`: **PASSED**
  - `npm run lint`: **PASSED**
  - `npm run test` (`vitest run`): **PASSED** (9 files, 45/45 tests)
  - `npm run test:e2e` (`playwright test`): **PASSED** (4/4 specs)
  - `npm run build`: **PASSED**
- **Remaining Limitations:** Live Google OAuth popup flow cannot run in headless CI without real test credentials.

---

## 5. Accessibility
- **Previous Weakness:** Global `:focus-visible` indicator and keyboard Tab checks across routes needed enforcement and automated verification.
- **Actual Code Change:** Enforced `:focus-visible { outline: 3px solid #1b5e20; outline-offset: 2px; }` in `src/app/globals.css`, verified `aria-current="page"` and `42px+` touch targets across role sidebars, and added keyboard Tab navigation E2E checks.
- **Tests Executed:** `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) across 12 routes + keyboard Tab check + 11-language form-state preservation — **PASSED** (0 critical/serious violations).
- **Remaining Limitations:** Some secondary labels on `/fpo`, `/buyers`, and `/orders` default to English in non-English locales; Web Speech API voice input varies by browser/OS.

---

## 6. Problem Statement Alignment (PS 2)
- **Previous Weakness:** Gemini Advisor produced generic netback boilerplate across unrelated questions; `/fpo`, `/buyers`, and `/orders` lacked unified role-focused workflows and interactive secondary forms.
- **Actual Code Change:**
  - Upgraded Gemini AI Advisor (`src/domain/gemini-schema.ts`, `src/app/api/assistant/explain/route.ts`, `src/lib/ai/gemini.ts`, `src/app/advisor/page.tsx`) with 10-category query routing, full role-scoped context (`orders`, `settlements`, `pledges`, `costLines`, `marketReferences`), and multilingual direct answers.
  - Delivered 8-section FPO Operational Control Centre (`src/app/fpo/page.tsx` + `src/components/layout/AppShell.tsx`) and 7-section B2B Buyer Procurement Dashboard (`src/app/buyers/page.tsx` + `src/components/buyers/*`).
  - Wired weighbridge recording (`/orders`) and Buyer business profile editing (`/buyers`).
- **Verification:** `docs/evaluation/GEMINI_AI_VERIFICATION.md`, Playwright E2E, and live production health/route checks — **PASSED**.
- **Remaining Limitations:** `liveMarketDataConfigured` is `false` in Vercel because `DATA_GOV_API_KEY` is not configured (records are transparently labelled as `DEMO DATA`).
