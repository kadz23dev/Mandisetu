# Technical Requirements Document (TRD)

## Stack
- Next.js App Router + TypeScript strict mode.
- Tailwind CSS and accessible component primitives.
- Supabase PostgreSQL, Auth, Storage only if needed, and RLS.
- Gemini API called only from server routes.
- Zod for request validation.
- Vitest for unit tests; Playwright for browser E2E; axe-core for accessibility.
- Vercel for hosting.

## Architecture rules
1. Server Components for initial reads where practical.
2. Route Handlers for mutations and external API access.
3. Domain services contain deterministic calculations and business rules.
4. Database constraints/RPC transactions enforce invariants, not just UI checks.
5. Every tenant-owned query is scoped to an authenticated membership.
6. Gemini is an explanation layer; it does not calculate canonical monetary results.
7. External market-data adapters preserve provenance and source timestamps.
8. Demo mode must be explicitly labelled and must never masquerade as live data.

## Data provider strategy
Use an adapter interface for official market data. Preferred research target: AGMARKNET data exposed through data.gov.in, subject to actual API availability, registration, quotas, terms and schema. Do not assume a public endpoint or scrape without permission. If unavailable, seed a small synthetic dataset labelled `DEMO — NOT LIVE MARKET DATA`. The UI must display provider, observation date and freshness.

## Security
- Supabase Auth; role and FPO membership checks on every server mutation.
- RLS policies for farmers, FPOs, buyers and admins.
- SECURITY INVOKER preferred. Any SECURITY DEFINER RPC must explicitly check `auth.uid()`, membership and role, use a safe `search_path`, revoke PUBLIC/anon and grant narrowly.
- Gemini and privileged keys server-only.
- Rate-limit AI and buyer offer endpoints.
- Validate and normalize all inputs using Zod.
- Use transactions and row locks for pledge allocation, lot assignment and settlement.
- Append-only audit events for sensitive transitions.
- Do not store Aadhaar, bank credentials or unnecessary sensitive identifiers in MVP.

## Reliability
- Idempotency keys for pledge, lot assignment, offer acceptance, status transition and settlement.
- Unique constraints prevent duplicate active pledges and duplicate transaction events.
- Monetary values use integer paise or PostgreSQL NUMERIC with defined scale; never binary floating point for money.
- Quantities use NUMERIC with explicit unit and precision.
- Store timestamps in UTC; display localised dates with timezone.
- Handle stale/missing provider data honestly.

## Performance
- Paginate market records, offers and pledges.
- Index commodity+market+observation_date, FPO+status, buyer+status, lot+status.
- Cache public market reference reads only with explicit freshness TTL.
- Never cache private farmer or settlement data across users.

## Deployment
- Vercel production deployment.
- Supabase migrations applied to the intended project.
- Environment variables configured in deployment settings.
- Production smoke test on farmer, FPO, buyer and market routes.
- No secrets committed to Git.
