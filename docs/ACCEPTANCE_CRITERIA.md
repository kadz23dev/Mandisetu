# Acceptance Criteria

## Market data
- Every displayed price includes provider/source, market, commodity, unit, observation date and freshness.
- Demo records carry a visible DEMO label.
- Stale or missing data is never presented as current.
- Comparisons reject incompatible units and clearly flag grade/variety mismatches.

## Netback
- Gross value = quantity normalized to the price unit × price.
- Each cost is itemised with basis and assumption.
- Total costs and estimated net are reproducible from visible values.
- Negative or nonsensical costs/quantities are rejected.
- Result is labelled estimate, not guaranteed payout.
- Ranking is by feasible estimated net, not headline price.

## Collective lots
- Three compatible pledges can be allocated to one lot.
- Incompatible grade/variety/harvest window is rejected or separated with a clear reason.
- Total allocated quantity cannot exceed farmer pledge or lot constraints.
- Concurrent allocation attempts cannot double-allocate quantity.
- Readiness shows target, compatible allocated quantity, shortfall and outstanding checks.

## Buyers and orders
- Buyer review status is visible and accurately named.
- Unreviewed buyer is never called verified.
- Offer contains price, quantity, quality, delivery and payment terms.
- Only authorised FPO role can accept offer.
- Invalid order status transitions are rejected.
- Each transition creates an audit event.

## Settlement
- Actual weighment is distinct from pledged quantity.
- Actual deductions are itemised.
- Farmer-level net payable is reproducible.
- Payment recorded is not equivalent to payment executed by the platform.

## AI and multilingual
- Gemini explanation uses supplied context only.
- AI output cannot overwrite price or netback calculation.
- Unsupported claims are flagged/avoided.
- English, Hindi and Marathi cover core navigation and transaction actions.
- Locale switch does not lose in-progress form data.

## Quality
- Typecheck, lint, unit tests and production build pass.
- E2E main workflow passes.
- Accessibility audit has no critical/serious unresolved violations on core screens.
- RLS tests demonstrate cross-tenant isolation.
