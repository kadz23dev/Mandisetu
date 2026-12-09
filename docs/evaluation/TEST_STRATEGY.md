# Test Strategy

## Unit tests
- Unit conversion across kg/quintal/tonne with explicit precision.
- Gross sale value and itemised cost calculation.
- Fixed, per-unit and percentage costs.
- Negative net estimates and missing cost warnings.
- Market freshness and stale-data labelling.
- Grade/variety/harvest-window compatibility.
- Pledge quantity limits and lot target progress.
- Offer ranking and expiry.
- Settlement allocation and rounding remainder handling.
- Locale fallback.

## Integration tests
- RLS: farmer cannot read another farmer's private pledge.
- FPO manager can access only their FPO's lots.
- Buyer can read only published eligible lots and modify own offers.
- Concurrent pledge allocation cannot over-allocate.
- Idempotency prevents duplicate offer acceptance and settlement.
- Invalid order transitions are rejected and audited.

## E2E
1. Farmer logs in and selects Marathi.
2. Farmer enters onion quantity and grade.
3. Farmer compares source-labelled options.
4. Farmer sees transparent cost breakdown and net estimate.
5. Farmer pledges quantity to an FPO lot.
6. FPO allocates compatible pledges and sees one incompatible pledge excluded.
7. Buyer submits offer.
8. FPO accepts offer.
9. FPO records collection, weighment, delivery and settlement.
10. Farmer sees final status and payout reconciliation.

## Accessibility
Run axe-core on farmer dashboard, market comparison, pledge form, FPO lot view, buyer offer form and order timeline. Manually test keyboard-only navigation and Marathi/Hindi labels.
