# MandiSetu — Netback Intelligence & Collective Selling

> **Don't chase the highest mandi price. Compare the highest realistic net payout.**

- **Public Production URL:** https://mandisetu-beta.vercel.app/
- **Main Branch Vercel URL:** https://mandisetu-git-main-shivendra23.vercel.app/ *(Vercel Deployment Protection / SSO may apply to branch URLs unless disabled in Vercel Project Settings)*
- **GitHub Repository:** https://github.com/shivendrabhapkar/Mandisetu

**MandiSetu** is an AI-powered agricultural market intelligence and collective-selling platform built for **PromptWars × HackAegis (PS 2: Transparent Markets & Collective Selling for Farmers)**. It helps farmers and Farmer Producer Organizations (FPOs) compare markets by **estimated net realisation after costs**, assemble **commercially compatible bulk lots**, evaluate **explicitly reviewed buyers**, track **end-to-end order & settlement lifecycles**, and understand trade-offs in **11 Indian languages with voice recognition and voice typing**.

---

## Core Product Differentiators

1. **Netback Intelligence Engine (`src/domain/netback.ts`)**
   - Deterministic integer-paise calculation (`1 INR = 100 paise`) with explicit unit conversion across `kg`, `quintal` (`100 kg`), and `tonne` (`1000 kg`).
   - Itemised deductions: transport, loading, unloading, packaging, handling, commission/mandi cess, quality deductions, and user-entered expenses.
   - Ranks feasible selling options by **estimated net payout**—not headline mandi rate—and surfaces stale prices, grade mismatches, and missing cost assumptions.

2. **FPO Collective Lot Readiness (`src/domain/collective-lot.ts`)**
   - Evaluates farmer produce pledges across commodity, variety, grade, harvest window overlap, pickup radius, and quality/packaging acknowledgement.
   - Pools compatible pledges atomically while **excluding incompatible pledges** (e.g., `Grade C` into a `Grade A` lot) with explicit reason codes—preventing double allocation and over-pledging.

3. **Reviewed Buyer Marketplace & Order Tracking (`src/domain/orders.ts`, `src/domain/settlement.ts`)**
   - Buyer profiles display explicit platform review terminology (`unreviewed`, `documents_submitted`, `platform_reviewed`, `rejected`, `suspended`)—never claiming government verification without an official integration.
   - Enforces valid order state transitions (`offer_accepted → collection_scheduled → collected → weighed → dispatched → delivered → settlement_pending → partially_settled / settled`), append-only `order_events`, actual weighment slips, and Hamilton largest-remainder farmer payout reconciliation.

4. **11-Language Support + Voice Recognition & Voice Typing (`src/lib/i18n/`, `src/components/voice/`)**
   - Full language selector covering **Marathi (`mr`), Hindi (`hi`), English (`en`)**, plus **Gujarati (`gu`), Punjabi (`pa`), Tamil (`ta`), Telugu (`te`), Kannada (`kn`), Bengali (`bn`), Odia (`or`), and Malayalam (`ml`)**.
   - Preserves in-progress form inputs when switching languages.
   - Web Speech API **Voice Typing** on key fields, a multilingual **Voice Command** modal (`"बोलवा / Speak"`), and **Read Aloud** (`speechSynthesis`) for AI recommendations.

5. **Grounded Gemini Agricultural Advisor (`src/lib/ai/gemini.ts`)**
   - Server-only Gemini API integration constrained by strict Zod schema validation (`src/domain/gemini-schema.ts`) and anti-guarantee checks.
   - Deterministic application code computes all monetary figures; Gemini explains trade-offs and cites supplied record IDs. Falls back cleanly to a deterministic multilingual explainer when `GEMINI_API_KEY` is unconfigured.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework & UI | Next.js 15 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS v4, Lucide Icons |
| Validation & Schema | Zod (`zod`) |
| Auth & Realtime DB | Firebase Authentication + Firebase Realtime Database (`firebase`, `firebase-admin`, `database.rules.json`) |
| AI Advisory | Google Gemini API (server-side only) with deterministic fallback |
| Testing & Accessibility | Vitest (unit & integration), Playwright + `@axe-core/playwright` (E2E & WCAG 2.1 AA) |
| Hosting & CI | Vercel + GitHub Actions (`.github/workflows/ci.yml`) |

---

## Security & Privacy Highlights

- **Firebase Auth & RTDB Rules (`database.rules.json`):** Default-deny root rules; server-verified Firebase ID tokens / HttpOnly session cookies (`src/lib/security/auth-guard.ts`); authoritative role checks from `users/{uid}`; private farmer pledges hidden from buyers and public views; append-only `order_events` and `audit_events`; non-admin users cannot elevate roles or self-verify buyer status.
- **Demo Sandbox Isolation:** When Firebase Admin environment variables are absent, the app runs in a visibly badged **Demo Sandbox Mode** using HMAC-SHA256 signed HttpOnly cookies and synthetic Maharashtra demo records (automatically disabled when Firebase Admin is configured).
- **Hardening Controls:** Zod payload validation, sliding-window rate limiting (`src/lib/security/rate-limit.ts`), `Idempotency-Key` protection (`src/lib/security/idempotency.ts`), AI prompt sanitization (`src/lib/security/sanitize.ts`), and strict HTTP security headers + CSP in `next.config.ts`.
- See [SECURITY.md](./SECURITY.md) for the complete security architecture.

---

## Application Routes

| Route | Purpose |
|---|---|
| `/` | Farmer & FPO Dashboard (hero netback recommendation, AI advisor summary, market comparison, collective lot readiness, recent orders) |
| `/markets` | Market Price Intelligence with voice search, source badges, observation dates, and freshness status |
| `/netback` | Interactive Netback Calculator with custom cost overrides, voice input, itemised breakdown, and Gemini explanation |
| `/fpo` | Farmer produce pledge submission, FPO lot creation, atomic pledge allocation, and incompatible-pledge diagnostics |
| `/buyers` | Buyer directory with explicit review statuses, purchase requirements, competing offers, and offer acceptance |
| `/orders` | Order status workflow, append-only event history, weighbridge slips, and farmer-level settlement ledger |
| `/advisor` | Contextual Gemini AI Agricultural Advisor with voice typing and speech read-aloud |
| `/api/health` | Runtime configuration status (never exposes secrets) |

---

## Local Development & Verification

### 1. Prerequisites
- Node.js 20+ LTS

### 2. Setup
```bash
npm install
cp .env.example .env.local
```
Leave `.env.local` values blank to run in clearly labelled **Demo Sandbox Mode**, or populate your Firebase, Gemini, and optional `data.gov.in` keys.

### 3. Commands
```bash
npm run dev          # Start local dev server (http://localhost:3000)
npm run typecheck    # Strict TypeScript check
npm run lint         # ESLint check
npm run test         # Vitest unit & security integration suite (22 tests)
npm run build        # Production Next.js build
npm run test:e2e     # Playwright E2E + axe-core WCAG 2.1 AA audit across all 7 routes
```
*(On Windows PowerShell if script execution is restricted, run `npm.cmd` / `npx.cmd`.)*

---

## Deployment (Firebase + Vercel)

1. **Deploy Firebase RTDB Rules:**
   ```bash
   npx firebase-tools login
   npx firebase-tools use <your-firebase-project-id>
   npx firebase-tools deploy --only database
   ```
2. **Deploy to Vercel:**
   - Import `https://github.com/shivendrabhapkar/Mandisetu` into Vercel (Framework Preset: **Next.js**).
   - Add client (`NEXT_PUBLIC_FIREBASE_*`) and server-only (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_DATABASE_URL`, `GEMINI_API_KEY`, `SESSION_SECRET`) environment variables from `.env.example`.
   - Set `NEXT_PUBLIC_DEMO_MODE=false` once Firebase credentials are configured, and add your Vercel domain to **Firebase Console → Authentication → Settings → Authorized domains**.
   - Full checklist: [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).

---

## Product Honesty & Known Limitations

- Market reference prices without a live `MARKET_DATA_API_KEY` are synthetic illustrative records and carry a visible **`DEMO SYNTHETIC`** badge.
- Estimated net payout and AI recommendations are decision-support estimates based on entered/sample costs, never guaranteed proceeds.
- `"Platform Reviewed"` buyer status reflects platform document review only and is not government verification.
- Settlement ledgers in this MVP are informational reconciliation records; MandiSetu does not execute live bank transfers.
- See [docs/evaluation/EVALUATION_EVIDENCE.md](./docs/evaluation/EVALUATION_EVIDENCE.md) for the complete verification matrix and test evidence.
