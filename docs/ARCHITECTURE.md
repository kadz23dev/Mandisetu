# Architecture (Implemented)

## High-level components
1. **Presentation (`src/app/`, `src/components/`):** Farmer dashboard (`/`), Market Price Intelligence (`/markets`), Netback Intelligence (`/netback`), FPO Collective Lot Optimizer (`/fpo`), Reviewed Buyer Marketplace (`/buyers`), Order & Settlement Tracking (`/orders`), Gemini AI Agricultural Advisor (`/advisor`), 11-language selector (`src/lib/i18n/`), and Web Speech API voice typing & command modal (`src/components/voice/VoiceSupport.tsx`).
2. **Application API (`src/app/api/`):** Authenticated Next.js App Router Route Handlers with Zod request validation, sliding-window rate limiting, idempotency keys, and safe JSON error envelopes.
3. **Domain Services (`src/domain/`):** Pure deterministic integer-paise money utilities (`money.ts`), unit conversion (`units.ts`), freshness evaluator (`freshness.ts`), netback ranking (`netback.ts`), collective lot compatibility & atomic allocation guard (`collective-lot.ts`), order state machine (`orders.ts`), settlement reconciliation (`settlement.ts`), and Gemini grounding validator (`gemini-schema.ts`).
4. **Persistence & Security (`src/lib/firebase/`, `src/lib/store/`, `database.rules.json`):**
   - **Production Mode:** Firebase Authentication + Firebase Realtime Database (`firebase-admin` server SDK with RTDB `transaction()` and `database.rules.json` role/tenant isolation).
   - **Demo Sandbox Mode:** Activated automatically when Firebase Admin environment variables are not configured; uses HMAC-signed HttpOnly cookies and an isolated server-side atomic store with clearly badged synthetic Maharashtra demo records.
5. **Integrations:** Optional AGMARKNET / `data.gov.in` adapter with 15-minute public cache (`src/lib/market-data/adapter.ts`) and server-only Gemini API explainer (`src/lib/ai/gemini.ts`) with deterministic multilingual fallback.

## AI & Security Boundaries
- Deterministic TypeScript domain services perform all monetary arithmetic and ranking; Gemini receives structured context and explains trade-offs without inventing prices or guaranteeing profit.
- Firebase Admin credentials and `GEMINI_API_KEY` are strictly server-only (`import "server-only"`).
