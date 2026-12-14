# Test Strategy: PSP Registry

## 1. Purpose and scope

The PSP Registry is a fictional web application where analysts submit registration applications for payment service providers (PSPs) and reviewers approve or reject them. This strategy covers the web UI, the REST API and the business rules behind them.

**In scope:** authentication and role-based access, application submission and validation, risk rating, review workflow and audit trail, search and filtering, accessibility (WCAG 2.1 AA), basic performance, and security checks for injection.

**Out of scope:** load testing at production volumes, penetration testing, cross-browser testing beyond Chromium, and email notifications. The app has no email feature.

## 2. Test levels (test pyramid)

| Level | Tool | What it proves | Count |
|---|---|---|---|
| Unit | `node:test` | Business rules (validation, risk boundaries, workflow transitions) in isolation. These were written first, TDD style. | 9 |
| API | Playwright `request` + Ajv | Status codes, contracts (JSON Schema), auth (401/403), validation (422), conflicts (409), workflow | 39 |
| UI end-to-end | Playwright + Page Object Model | User journeys, form errors, role-based screens, network failure handling, XSS escaping. Each journey is cross-checked against the API. | 15 + 3 mobile |
| BDD | playwright-bdd (Gherkin) | Business-readable acceptance scenarios shared with analysts and product owners | 9 |
| Accessibility | axe-core + keyboard tests | No WCAG 2.1 A/AA violations; skip link, focus order, error summary focus | 6 |
| Performance smoke | Playwright `request` | p95 latency below 300 ms with 20 parallel users; 20 parallel creates succeed with unique IDs | 2 |

## 3. Test design techniques

- **Equivalence partitioning and boundary values:** legal name length (1/2/120/121), business number length (8/9/10 digits), risk thresholds ($1,000,000 and $10,000,000 on each side).
- **State transition testing:** every valid and invalid move in the workflow Submitted → Under review → Approved or Rejected.
- **Decision table:** safeguarding is required only when "Holding funds" is selected.
- **Data-driven tests:** one table row per validation rule, so adding a rule means adding a row.
- **Negative and security testing:** forged tokens, missing tokens, wrong roles, HTML/script injection in free text.

## 4. Test data

Every test creates its own data through the API with a unique business number (`tests/support/data.ts`), so tests are independent and run in parallel. A global setup resets the in-memory store before each run (`POST /api/test/reset`). That endpoint only works when the app is started with `TEST_MODE=1`.

## 5. Environments and entry/exit criteria

- **Entry:** build succeeds, type check passes, unit tests pass.
- **Exit (quality gate):** all smoke tests pass; 0 failed regression tests; 0 axe violations; p95 under the threshold; no open Critical or High defects.

## 6. Defect management

Each failure produces a screenshot, a Playwright trace (DOM, network and console) and a JUnit entry. Defects are logged in Jira or Azure Boards with steps to reproduce, expected vs actual results, severity, and the trace attached.

| Severity | Example |
|---|---|
| Critical | Workflow lets an application be approved without review |
| High | Validation accepts a 10-digit business number |
| Medium | Error message unclear but rule enforced |
| Low | Cosmetic issue |

## 7. Proof that the suite finds defects

Three defects were deliberately planted to check that the tests detect real problems:

| Planted defect | Caught by |
|---|---|
| Risk threshold changed from `>` to `>=` | API boundary test at exactly $10,000,000 |
| Workflow allows Submitted → Approved | API state-transition test and BDD scenario |
| Legal name rendered without HTML escaping | UI XSS test and axe scan (injected image had no alt text) |

All three were caught (5 failing tests), and all tests passed again once the app was restored.

## 8. Risks

| Risk | Mitigation |
|---|---|
| Flaky UI tests | Web-first assertions (auto-wait), waits on API responses instead of fixed sleeps, one retry in CI, traces on failure |
| Shared test data collisions | Unique data per test, no reliance on record counts |
| Performance results vary by agent | Thresholds are configurable (`P95_LIMIT_MS`); trend in the JUnit history |
