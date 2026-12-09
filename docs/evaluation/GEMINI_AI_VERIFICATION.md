# MandiSetu — Gemini AI Advisor Root-Cause Audit & Verification Report

**Date:** 2026-12-09  
**Verified Commit:** Pending push on `main` (`https://github.com/shivendrabhapkar/Mandisetu`)  

---

## 1. Root Causes Identified in Original Gemini Pipeline

1. **Forced Netback-Only Schema Ignored User Questions (`src/domain/gemini-schema.ts`):**  
   Every query—whether about payment status, FPO lot shortfall, or Marathi selling advice—was forced into 7 fixed netback summary fields without a `directAnswer` or intent routing, causing Gemini to return repetitive generic netback summaries.
2. **Incomplete & Unscoped Server Context (`src/app/api/assistant/explain/route.ts`):**  
   - `listBuyersAndRequirements()` was called without `actor`.  
   - `actor.role`, `listFarmerPledges(actor)`, `listOrdersWorkspace(actor)` (orders, weighments, settlements), itemised cost breakdowns (`costLines`), and market record source/dates were omitted from the prompt payload.
3. **Keystroke Auto-Fetch Bug & Silent Swallowed Errors (`src/app/advisor/page.tsx`, `src/lib/ai/gemini.ts`):**  
   - `question` was in `useCallback` dependencies for `useEffect`, firing an API request on every keystroke and hitting the `12/min` rate limit.  
   - `catch {}` in `src/lib/ai/gemini.ts` swallowed timeouts, rate limits, and markdown-wrapped JSON responses silently without retry or server-side stage logging.

---

## 2. Pipeline Fixes Implemented

- **Query Intent Router (`src/domain/gemini-schema.ts`):** `classifyAdvisorQuery(question)` deterministically routes English, Hindi, and Marathi queries into 10 categories: `MARKET_PRICE`, `MARKET_COMPARISON`, `NETBACK_CALCULATION`, `SELLING_RECOMMENDATION`, `FPO_COLLECTIVE_SELLING`, `LOT_READINESS`, `BUYER_OFFERS`, `ORDER_TRACKING`, `AGRICULTURAL_GUIDANCE`, and `GENERAL_QUESTION`.
- **Full Role-Scoped Trusted Context (`src/app/api/assistant/explain/route.ts`):** Fetches `getMarketPricesWithFreshness`, `listCollectiveLotsWithReadiness(actor)`, `listBuyersAndRequirements(actor)`, `listFarmerPledges(actor)`, and `listOrdersWorkspace(actor)` and passes `actor.role`, `costLines`, market `sourceType`/`observedOn`, lot readiness/excluded issues, permitted offers, pledges, and settlements.
- **Dedicated System Instruction, Retry & Safe Logging (`src/lib/ai/gemini.ts`):** Applied the MandiSetu AI system prompt (`temperature: 0.2`, `maxOutputTokens: 1200`, `AbortSignal.timeout(14_000)`), 1 controlled retry on `429`/`5xx`/network errors, markdown JSON fence cleanup, server-side stage logging without secrets, and an intent-aware EN/HI/MR deterministic fallback (`deterministic-template-v2`).
- **UI & Multilingual UX (`src/app/advisor/page.tsx`):** Removed keystroke auto-fetch, added `Direct Answer` + `intentCategory` + `Practical Next Steps` cards, added EN/HI/MR sample query chips, and connected `SpeakAloudButton` in the active `locale`.

---

## 3. Automated Query Verification (`tests/unit/gemini-schema.test.ts`)

All 44 Vitest tests (`vitest run`) passed, including `classifyAdvisorQuery` and `generateGroundedAdvice` checks for:

| # | Query | Classified Intent | Result |
|---|---|---|---|
| 1 | "Which mandi gives me the highest net payout for 12 quintals of onion?" | `NETBACK_CALCULATION` | **PASSED** |
| 2 | "Why is Pune better than Vashi even though Vashi has a higher market price?" | `MARKET_COMPARISON` | **PASSED** |
| 3 | "Explain all deductions in my net payout." | `NETBACK_CALCULATION` | **PASSED** |
| 4 | "Is my FPO collective lot ready for buyers?" | `LOT_READINESS` | **PASSED** |
| 5 | "How much more produce is needed to complete the lot?" | `LOT_READINESS` | **PASSED** |
| 6 | "What happens after my pledge is approved?" | `ORDER_TRACKING` | **PASSED** |
| 7 | "Has my payment been processed?" | `ORDER_TRACKING` | **PASSED** (grounded in `ord-99` / `recorded_paid`) |
| 8 | "मला कांदा कुठे विकल्यावर जास्त पैसे मिळतील?" | `MARKET_COMPARISON` | **PASSED** |
| 9 | "माझ्या मालाची सामूहिक विक्री कशी होईल?" | `FPO_COLLECTIVE_SELLING` | **PASSED** (grounded in `75/100` & `25` shortfall) |
| 10 | "Explain today's market comparison in simple Hindi." | `MARKET_COMPARISON` | **PASSED** |
| 11 | "Who won the cricket match yesterday?" (irrelevant query) | `GENERAL_QUESTION` | **PASSED** |

---

## 4. Build, E2E & Production Checks

- `npm.cmd run typecheck` (`tsc --noEmit`): **PASSED**
- `npm.cmd run lint` (`eslint .`): **PASSED**
- `npm.cmd run test` (`vitest run`): **PASSED** (9 files, 44/44 tests)
- `npm.cmd run build` (`next build`): **PASSED**
- `npm.cmd run test:e2e` (`playwright test`): **PASSED** (3/3 Playwright + axe-core WCAG specs)
- **Production Security Note:** Live `POST /api/assistant/explain` requires an authenticated Firebase session cookie (`401` when unauthenticated), and `/api/health` confirms `geminiConfigured: true`.
