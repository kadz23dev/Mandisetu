# Antigravity Master Build Prompt — MandiSetu

You are the autonomous senior full-stack engineer. Build the existing MandiSetu project according to the documentation in `docs/`. Do not merely plan; implement, test, and prepare deployment.

## Product
MANDISETU: farmer selling-decision engine focused on **net realisation after costs + FPO collective lot readiness**. Do not build a generic mandi-price dashboard.

## Non-negotiable
- Read PRD, TRD, TECHNICAL_DECISIONS, ARCHITECTURE, DATABASE_SCHEMA, API_DOCUMENTATION, USER_FLOWS, ACCEPTANCE_CRITERIA, IMPLEMENTATION_PLAN and evaluation docs first.
- Preserve exact PS 2 requirements.
- Use Next.js App Router, TypeScript, Tailwind, Supabase and Gemini where credentials exist.
- Do not expose secrets client-side.
- Do not fake live data, buyer verification, payments, or AI capabilities.
- If external data/API credentials are unavailable, use clearly labelled synthetic demo data.
- No claim of 100/100 or guaranteed farmer profit.
- Make a responsive, minimalist, farmer-friendly interface with large touch targets, clear numbers, simple words, and Marathi/Hindi/English.
- Avoid overloading the screen with charts or jargon.

## Core experience
1. Farmer dashboard: produce, active pledges, market opportunities, lot status.
2. Market intelligence: price records with market, commodity, grade/variety, unit, source and date.
3. Netback comparison: at least three selling options, itemised cost assumptions, gross value, estimated net and warnings.
4. Collective lot: farmer pledges, FPO review, compatibility checks, target progress, excluded pledge reasons.
5. Buyer marketplace: demand requirements, explicit platform review status, offers with price and terms.
6. Order tracking: offer accepted → collection → weighment → dispatch → delivery → settlement.
7. Gemini advisor: explain structured data only; deterministic service calculates all money. Validate response and show sources.
8. Locale selector: English, Hindi, Marathi; preserve form state on switching.

## Visual design
- Minimalist, trustworthy, warm agricultural visual identity.
- Off-white/light background, deep green primary, restrained saffron accent.
- Clear typography, high contrast, spacious layout.
- Mobile-first farmer workflows; desktop FPO workspace.
- Use icons sparingly; never rely on color alone.
- Provide accessible labels, focus, keyboard navigation and helpful empty/error/loading states.
- Use realistic agricultural context, not generic fintech visuals.

## Build order
1. Inspect repo and establish runnable Next.js project.
2. Configure Supabase Auth/schema/RLS or clearly labelled demo mode.
3. Implement domain services and unit tests for netback and lot compatibility.
4. Implement market records and comparison.
5. Implement farmer pledge and FPO lot allocation.
6. Implement buyer demand/offers.
7. Implement order events, weighment and settlement ledger.
8. Implement Gemini explanation endpoint and multilingual UI.
9. Run typecheck, lint, tests, E2E, axe and production build.
10. Deploy to Vercel if authenticated; verify live routes.

## Critical logic
- Never rank by headline price alone.
- Use deterministic `gross - itemised costs = estimated net`.
- Show source and date; distinguish official market reference, buyer quote, demo value, estimate and AI explanation.
- Do not compare incompatible units or grades without warning.
- Never pool incompatible grades just to meet quantity.
- Pledge allocation must be atomic and cannot exceed available quantity.
- Buyer review label must not imply government verification.
- Actual weighed quantity and settlement must be separate from estimates.
- Gemini cannot invent or overwrite authoritative values.

## Final verification
Run every available check and report PASSED/FAILED/NOT RUN/BLOCKED. Include actual GitHub URL, repository size and branch count if event rules require them. Deploy and return only a verified live URL. Never invent credentials or claim deployment without checking.

Start implementation now. Build the smallest complete end-to-end pilot, not a broad incomplete platform.
