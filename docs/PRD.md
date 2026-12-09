# Product Requirements Document (PRD)

## 1. Product vision
Help farmers and FPOs make better selling decisions by connecting transparent market references, itemised net-realisation estimates, compatible collective lots, buyer offers, and transaction visibility.

## 2. Problem statement alignment
PS 2 requires market-price intelligence, price comparison, selling recommendations, net-realisation estimation, collective selling through FPOs, buyer connectivity, order/transaction tracking, and multilingual accessibility. It also expects Gemini-based contextual insights, reliable source metadata, and a practical farmer–FPO–buyer workflow.

## 3. Users and jobs-to-be-done
### Farmer
- Understand available market references for a commodity and grade.
- Compare expected net payout across selling options.
- Pledge a quantity to a compatible FPO lot.
- Track whether produce is collected, weighed, delivered, and paid.

### FPO manager
- Review farmer pledges and reject incompatible lots with reasons.
- Build lots against explicit buyer requirements.
- See quantity shortfall, grade mix, harvest window, pickup and logistics readiness.
- Compare offers using estimated net realisation and terms.
- Reconcile final weighed quantities and farmer-level payouts.

### Buyer
- Publish demand with commodity, variety, grade, quantity, location, delivery terms, price basis, and validity.
- Submit an offer against a lot.
- View only permitted lot and transaction information.

## 4. Product differentiator
### Netback Intelligence
The platform ranks selling options by estimated net realisation after itemised costs, not headline price.

### Collective Lot Readiness
The platform checks whether pledged farmer quantities are commercially compatible with a buyer's requirement before showing a lot as ready. Compatibility dimensions: commodity, variety, grade/allowed grade range, harvest window, quantity, pickup radius, and handling constraints.

## 5. Functional requirements
### FR-01 Market price intelligence
Store and display source, source record/reference, commodity, market, variety/grade where available, unit, min/max/modal price, currency, observation date, retrieval timestamp, and freshness status. Never silently treat stale records as today's prices.

### FR-02 Price comparison
Compare only compatible units and comparable commodity/grade records. Show data date and source on every row.

### FR-03 Net-realisation calculator
Inputs: quantity, price basis, transport, loading/unloading, packaging, handling, commission/fees, quality deductions, and other explicitly named costs. Support per-quintal, per-kg, per-lot and fixed costs with unit conversion and validation. Show gross value, each cost, total costs, net estimate, and assumptions.

Formula:
`estimated_net = gross_value - sum(itemised_costs)`.
All calculations are deterministic and covered by tests.

### FR-04 Selling recommendations
Rank feasible options by estimated net realisation. Include freshness, quantity/grade compatibility, transport assumptions, buyer terms and confidence/data completeness. Do not recommend an option with missing critical assumptions as if it were definitive.

### FR-05 Collective selling
Farmers submit pledges to an FPO. FPO managers create lots and assign compatible pledges. Prevent over-pledging beyond farmer-declared available quantity. Keep pledged, accepted, weighed and released quantities distinct.

### FR-06 Buyer connectivity
Buyers can post demand and submit offers. Buyer review status: `unreviewed`, `documents_submitted`, `platform_reviewed`, `rejected`, `suspended`. Never label as government-verified without an actual official integration.

### FR-07 Order tracking
Track: `draft`, `open_for_offers`, `offer_received`, `offer_accepted`, `collection_scheduled`, `collected`, `weighed`, `dispatched`, `delivered`, `settlement_pending`, `partially_settled`, `settled`, `cancelled`, `disputed`. Each transition records actor, timestamp, and optional evidence/reference.

### FR-08 Settlement reconciliation
Record actual weighment and deductions separately from estimates. Calculate farmer payout allocation transparently. Any pooled cost allocation method must be visible and agreed by the FPO (default proportional to accepted net weight; configurable only with explicit audit trail).

### FR-09 Gemini advisor
Gemini receives structured, authorised context and returns a constrained explanation. It may explain trade-offs and missing data; it cannot invent market prices, buyers, costs, or guarantee profits. Display cited input records and an AI-generated label.

### FR-10 Multilingual interface
Initial locales: Marathi (`mr`), Hindi (`hi`), English (`en`). Translate navigation, forms, errors, statuses, key explanations and AI response where supported. Persist locale preference. Use simple farmer-friendly wording and numeric/unit clarity.

### FR-11 Accessibility
Mobile-first layouts, large touch targets, semantic forms, keyboard navigation, visible focus, screen-reader labels, sufficient contrast, text alternatives, and no color-only status communication.

## 6. Non-functional requirements
- Server-side authorization and Supabase RLS for all farmer/FPO/buyer data.
- No service-role key in browser bundles.
- Audit trail for pledges, offer decisions, order status and settlement edits.
- Idempotent state-changing operations.
- Validate all quantities, units, dates and cost inputs.
- Data provenance and freshness visible.
- Responsive on low-end mobile devices; graceful network failure.
- Do not collect unnecessary personal data.

## 7. MVP scope
P0: authentication/role isolation, market reference dataset adapter or clearly labelled sample records, netback calculator, farmer pledge, FPO lot readiness, buyer demand/offer, order status, settlement ledger, three-language UI, grounded Gemini explanation, tests and deployment.

P1: map-based pickup clustering, document upload, CSV export, notifications, richer historical trend charts.

P2: payment rails, logistics booking, e-NAM/ONDC transaction integration, automated quality grading, nationwide buyer verification.

## 8. Success measures for demo
- A farmer can compare at least three explicitly sourced or clearly synthetic options.
- Each comparison shows all cost assumptions and computed net estimate.
- An FPO can combine at least three compatible pledges into a lot.
- Incompatible pledges are blocked or flagged with reasons.
- A buyer can submit an offer and FPO can accept/reject it.
- Order timeline and farmer payout reconciliation can be demonstrated.
- UI switches between Marathi, Hindi and English.
- Gemini explanation references supplied context and avoids unsupported claims.
