# Requirements Traceability Matrix

| ID | Requirement | Unit | API | UI | BDD | A11y/Perf |
|---|---|---|---|---|---|---|
| REQ-01 | Users sign in with email and password; wrong details are refused | | auth.api: sign-in, refused logins | login.ui: sign in, wrong password | Background steps | a11y: keyboard sign-in |
| REQ-02 | Protected pages and endpoints require a session | | auth.api: 401 without token, forged token | login.ui: redirect, sign out | | |
| REQ-03 | Only reviewers can change status | | auth.api: analyst gets 403 | review.ui: analysts see no controls | | |
| REQ-04 | Legal name is 2–120 characters | boundaries | 422 too short / too long | empty form errors | Required fields scenario | |
| REQ-05 | Business number is exactly 9 digits and unique | 9-digit rule | 422 cases, 409 duplicate | duplicate shown on form | Required fields scenario | |
| REQ-06 | Email, province and activities are valid | rules | 422 cases | empty form errors | | |
| REQ-07 | Safeguarding is required when the provider holds funds | decision table | 422 case, dropped when not holding | question shown/hidden | Submit scenario | |
| REQ-08 | Risk rating: High / Medium / Low by funds and volume | boundaries | 4 boundary tests | detail shows High | Scenario Outline (4 rows) | |
| REQ-09 | Workflow: Submitted → Under review → Approved or Rejected | transitions | happy path, 3 invalid moves (409), unknown status (422) | approve journey | Approve; cannot skip review | |
| REQ-10 | Rejection needs a reason of at least 10 characters, kept in the history | reason rule | 422 short reason, reason stored | reject journey | Reject scenario | |
| REQ-11 | Search by name or business number; filter by status | | search, status filter | search + filter | | |
| REQ-12 | API responses follow the published contract | | JSON Schema checks (list, item, error) | | | |
| REQ-13 | Pages meet WCAG 2.1 AA | | | | | 4 axe scans, keyboard, focus |
| REQ-14 | User input cannot inject scripts | | | XSS test | | |
| REQ-15 | UI copes with back-end errors | | | mocked 500 test | | |
| REQ-16 | List p95 under 300 ms with 20 users; parallel creates are safe | | | | | perf: 2 tests |
