# MandiSetu — Netback Intelligence & Collective Selling

**Tagline:** Don't chase the highest mandi price. Compare the highest realistic net payout.

## Chosen Challenge
PromptWars × HackAegis — PS 2: **MANDISETU: Transparent Markets & Collective Selling for Farmers** (Agriculture & Market Intelligence).

## Unique Product Differentiation
1. **Netback Intelligence Engine (`src/domain/netback.ts`):** Deterministic integer-paise calculation (`gross - itemised costs = estimated net`) with unit conversion (`kg` / `quintal` / `tonne`), transport/loading/packaging/commission/quality-deduction breakdown, freshness tracking, and ranking by **estimated net payout**—not headline mandi price.
2. **Collective Lot Readiness (`src/domain/collective-lot.ts`):** Evaluates farmer pledges across commodity, variety, grade, harvest window, pickup radius, and quality terms. Pools compatible pledges atomically and excludes incompatible grades (e.g. `Grade C` into a `Grade A` lot) with explicit reasons.
3. **11-Language Support & Voice Typing / Commands (`src/lib/i18n/`, `src/components/voice/`):** Full support for **Marathi (`mr`), Hindi (`hi`), English (`en`)**, plus **Gujarati, Punjabi, Tamil, Telugu, Kannada, Bengali, Odia, and Malayalam** with Web Speech API voice typing (`mr-IN`, `hi-IN`, `en-IN`, etc.) and SpeechSynthesis read-aloud while preserving form state on language switch.
4. **Firebase Auth & Realtime Database Security (`database.rules.json`):** Server-verified Firebase ID tokens / HttpOnly session cookies, strict RTDB security rules, append-only order & audit trails, rate limiting, and idempotency keys (plus an explicitly badged **Demo Sandbox** when Firebase env keys are unconfigured).
5. **Grounded Gemini Agricultural Advisor (`src/lib/ai/gemini.ts`):** Server-only Gemini explanation constrained by Zod schema validation and deterministic calculations, with a multilingual deterministic fallback when `GEMINI_API_KEY` is absent.

## Tech Stack
- **Frontend & API:** Next.js 15 App Router, React 19, TypeScript (strict mode), Tailwind CSS v4, Zod
- **Auth & Realtime DB:** Firebase Authentication + Firebase Realtime Database (`firebase` + `firebase-admin` + `database.rules.json`)
- **AI:** Google Gemini API (`GEMINI_API_KEY` server-only) with deterministic fallback
- **Testing & Accessibility:** Vitest (unit + integration), Playwright + `@axe-core/playwright` (E2E & WCAG 2.1 AA)
- **Hosting:** Vercel

## Product Honesty & Limitations
- Government market prices, buyer quotations, modelled costs, and AI explanations are labelled separately.
- When `MARKET_DATA_API_KEY` is unconfigured, market prices carry a visible `DEMO — SYNTHETIC ILLUSTRATIVE` badge.
- Net realisation is an estimate based on entered/sample assumptions, never a guaranteed profit.
- `"Platform Reviewed"` buyer status is not equivalent to government verification.
- Settlement entries are informational reconciliation ledgers; the platform does not execute bank transfers in this MVP.

## Local Setup & Commands
1. Install Node.js 20+ LTS.
2. Install dependencies: `npm install` (on Windows PowerShell if scripts are restricted, use `npm.cmd`).
3. Copy `.env.example` to `.env.local` and configure Firebase / Gemini keys (or leave empty to run in clearly labelled Demo Sandbox Mode).
4. Run checks:
   - `npm run typecheck`
   - `npm run lint`
   - `npm run test`
   - `npm run build`
   - `npm run test:e2e`
5. Start locally: `npm run dev` (or `npm run start` after build).

## Key Routes
- `/` — Farmer & FPO Dashboard (Hero netback, AI advisor, market comparison, collective lot progress, transactions)
- `/markets` — Source-labelled Market Price Intelligence with voice search
- `/netback` — Interactive Netback Calculator & Itemised Cost Comparison
- `/fpo` — Farmer Pledge Submission & FPO Collective Lot Optimizer
- `/buyers` — Reviewed Buyers, Purchase Requirements & Competing Offers
- `/orders` — Order Lifecycle Stepper, Weighments & Settlement Ledger
- `/advisor` — Grounded Gemini Agricultural Advisor with Voice Input & Read-Aloud
