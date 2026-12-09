# Evaluation Matrix

| Dimension | High-value evidence | Automated checks | Manual evidence |
|---|---|---|---|
| Code Quality | Domain services separated from UI; strict types; schema validation; readable APIs | typecheck, lint, build | architecture walkthrough |
| Security | Supabase RLS; role checks; server-only secrets; audit log; idempotent mutations | RLS isolation tests, secret scan, dependency audit | attempt cross-role access |
| Efficiency | Paginated queries; indexed filters; cached public reference data with freshness; no redundant AI calls | query profiling, bundle analysis | low-bandwidth mobile demo |
| Testing | Netback and lot compatibility unit tests; transaction integration tests; E2E | Vitest, Playwright | full demo journey |
| Accessibility | Marathi/Hindi/English, semantic labels, keyboard, contrast, touch targets | axe-core | keyboard and mobile test |
| Problem Alignment | Price comparison after costs; FPO collective lot; buyer offer; transaction traceability | acceptance tests | farmer-to-settlement demo |

Do not invent numerical score weights or claim 100/100. Record actual evidence, test output and known limitations.
