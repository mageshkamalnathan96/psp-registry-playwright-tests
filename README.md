# PSP Registry: Playwright UI + API Test Automation

[![Playwright quality gate](https://github.com/mageshkamalnathan96/psp-registry-playwright-tests/actions/workflows/playwright.yml/badge.svg)](https://github.com/mageshkamalnathan96/psp-registry-playwright-tests/actions/workflows/playwright.yml)

An end-to-end test automation framework built with **Playwright and TypeScript**. It tests a realistic regulatory web application: a portal where analysts submit registration applications for **payment service providers (PSPs)** and reviewers approve or reject them.

The framework covers the whole test pyramid in one place: unit, API, UI, BDD, accessibility and performance tests. All of it runs as a quality gate in both **Azure DevOps** and **GitHub Actions**.

> The application under test is fictional and included in this repo, so anyone can clone and run the full suite in minutes. It is not affiliated with any real organization, and all data is invented.

## Results

| Suite | Tests | Result |
|---|---|---|
| Unit (business rules, TDD) | 9 | ✅ all pass |
| API (contract, auth, validation, workflow) | 39 | ✅ all pass |
| UI desktop (Page Object Model) | 15 | ✅ all pass |
| UI mobile (Pixel 7 emulation, smoke) | 3 | ✅ all pass |
| BDD (Gherkin scenarios) | 9 | ✅ all pass |
| Accessibility (axe-core, WCAG 2.1 AA, keyboard) | 6 | ✅ 0 violations |
| Performance smoke | 2 | ✅ p95 ≈ 45 ms with 20 parallel users (limit 300 ms) |
| **Total** | **83** | **full Playwright run ≈ 25 s** |

**Stability:** I ran all the browser suites 3 times in a row with `--repeat-each=3` (99 runs) and nothing failed intermittently.

**The tests catch real bugs.** I planted three defects in the app: an off-by-one risk threshold, a workflow that lets an application skip review, and an XSS hole. All three were caught (see [test strategy §7](docs/test-strategy.md#7-proof-that-the-suite-finds-defects)).

## What this project demonstrates

- **Playwright UI automation** using the Page Object Model, role- and label-based locators, web-first assertions and no fixed waits
- **API testing** with Playwright's `request` context: auth (401/403), validation (422), conflicts (409) and a state-machine workflow
- **Contract testing** with JSON Schema (Ajv). A test fails if a field is renamed, dropped or changes type
- **Cross-layer checks**: create a record in the UI, then verify it through the API; arrange data through the API, then act in the UI
- **BDD** with Gherkin `.feature` files (playwright-bdd), including a Scenario Outline with an Examples table
- **Accessibility testing**: axe-core WCAG 2.1 A/AA scans plus keyboard-only and focus-management checks
- **Performance smoke test**: p50, p95 and max latency under concurrent load, plus a concurrency-safety check
- **Network mocking**: simulate a back-end 500 error and check the UI degrades gracefully
- **Security**: forged and missing tokens, role escalation, script injection
- **Test design techniques**: boundary values, equivalence partitioning, decision table, state transitions, data-driven tables
- **CI/CD quality gates**: Azure DevOps multi-stage pipeline (results published to the Tests tab) and a GitHub Actions matrix
- **Test documentation**: a [test strategy](docs/test-strategy.md) and a [requirements traceability matrix](docs/requirements-traceability-matrix.md)

## Project structure

```
app/                         System under test (Express API + accessible HTML UI)
  server.js                  REST API, auth, in-memory data, test-mode reset
  validation.js              Business rules (validation, risk rating, workflow)
  public/                    Sign in, applications list, new application form, detail/review page
tests/
  unit/                      node:test unit tests for business rules
  api/                       auth, applications (CRUD + data-driven), workflow
  ui/                        UI specs + pages/ (Page Object Model)
  features/                  Gherkin .feature files + steps/
  a11y/                      axe-core scans and keyboard tests
  perf/                      latency and concurrency smoke tests
  support/                   fixtures, API client, JSON Schemas, test data builders, global setup
docs/                        Test strategy and traceability matrix
azure-pipelines.yml          Azure DevOps quality gate
.github/workflows/           GitHub Actions quality gate
playwright.config.ts         Projects: api, perf, ui-chromium, ui-mobile, a11y, bdd
```

## Run it locally

Requires Node.js 20 or later.

```bash
npm ci
npx playwright install chromium      # one-time browser download
npm run test:unit                    # business-rule unit tests
npm test                             # all Playwright suites (starts the app automatically)
npm run report                       # open the HTML report
```

Run a single suite:

```bash
npm run test:api      # API only
npm run test:ui       # desktop + mobile UI
npm run test:bdd      # Gherkin scenarios
npm run test:a11y     # accessibility
npm run test:perf     # performance smoke
npm run test:smoke    # everything tagged @smoke
```

To try the app by hand, run `npm run start:test` and open http://localhost:3100. Sign in as `analyst@demo.test` / `Demo#Analyst1` or `reviewer@demo.test` / `Demo#Reviewer1`.

**Useful options**

| Variable | Purpose |
|---|---|
| `BASE_URL` | Run against an already-deployed environment instead of starting the app locally |
| `CHROME_PATH` | Use an installed Chrome instead of downloading Playwright's browser |
| `P95_LIMIT_MS`, `PERF_CONCURRENCY`, `PERF_ROUNDS` | Tune the performance smoke test |

## API under test

| Method | Endpoint | Notes |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/login` | Returns a bearer token and role |
| GET | `/api/applications?q=&status=` | Search and filter |
| GET | `/api/applications/:id` | 404 if not found |
| POST | `/api/applications` | 201 created, 422 validation errors, 409 duplicate business number |
| PATCH | `/api/applications/:id/status` | Reviewer only (403 otherwise). Invalid transition returns 409; short rejection reason returns 422 |

**Risk rating:** High if the provider holds funds and handles more than $10M per year. Medium if it holds funds or handles more than $1M. Otherwise Low.

## Debugging failures

Every failure saves a screenshot, a video (in CI) and a **Playwright trace** (DOM snapshots, network and console). Open a trace with:

```bash
npx playwright show-trace test-results/<test-folder>/trace.zip
```

## Tech stack

Playwright · TypeScript · Node.js · Express · playwright-bdd (Gherkin/Cucumber syntax) · axe-core · Ajv (JSON Schema) · node:test · Azure DevOps Pipelines · GitHub Actions

## Author

**Magesh Kamalanathan**, QA / Software Test Engineer · [LinkedIn](https://www.linkedin.com/in/magesh-kamalanathan) · [GitHub](https://github.com/mageshkamalnathan96)
