# Risk Register

| Risk | Impact | Mitigation |
|---|---|---|
| Stale or incomplete mandi data | Bad selling decisions | Show source/date/freshness; block false “live” claims |
| Market modal price mistaken for actual offer | Misleading expectation | Distinguish reference price from buyer quotation |
| Incorrect transport estimate | Misranked options | Itemise assumptions; allow farmer/FPO edits; show sensitivity |
| Grade mismatch in pooled lot | Buyer rejection | Compatibility checks; segregate grades |
| Double allocation of farmer produce | Financial dispute | Transaction locks, constraints, idempotency |
| Buyer fraud or false verification | Farmer loss | Precise review status, evidence, report mechanism; no unsupported verification claims |
| Gemini hallucination | Misleading advice | Grounded structured context; deterministic arithmetic; cite source records |
| Language translation ambiguity | Misunderstanding | Plain-language review by fluent speakers; retain numeric/unit labels |
| Settlement disputes | Trust loss | Actual weighment, itemised deductions, append-only event trail |
| Privacy exposure | Farmer harm | Minimise personal data, RLS, consent, no public exact location |
| External API unavailable | Demo failure | Adapter abstraction and labelled synthetic fallback |
