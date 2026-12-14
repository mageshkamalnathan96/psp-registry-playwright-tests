import { test, expect } from "../support/fixtures";
import { buildApplication } from "../support/data";

test.describe("Applications list and new application form @ui", () => {
  test.beforeEach(async ({ signInAs }) => signInAs("analyst"));

  test("analyst submits a new application end to end, and the API confirms it @smoke", async ({ page, newApplicationPage, detailPage, analystApi }) => {
    const app = buildApplication({ activities: ["Holding funds"], safeguarding: "Trust account", annualVolumeCad: 12_500_000 });
    await newApplicationPage.open();
    await newApplicationPage.fill(app);
    await newApplicationPage.submitForm();

    await expect(page).toHaveURL(/application\.html\?id=\d+&created=1/);
    await expect(detailPage.notice).toHaveText("Application submitted.");
    await expect(detailPage.statusBadge).toHaveText("Submitted");
    await expect(detailPage.riskRating).toHaveText("High");
    await expect(detailPage.detail("Safeguarding")).toHaveText("Trust account");

    // Cross-layer check: the record the UI created is stored correctly in the back end.
    const id = new URL(page.url()).searchParams.get("id");
    const stored = await (await analystApi.get(id!)).json();
    expect(stored).toMatchObject({ legalName: app.legalName, businessNumber: app.businessNumber, riskRating: "High", status: "SUBMITTED" });
  });

  test("empty form shows an error summary and inline errors @regression", async ({ newApplicationPage }) => {
    await newApplicationPage.open();
    await newApplicationPage.submitForm();
    await expect(newApplicationPage.errorSummary).toBeVisible();
    await expect(newApplicationPage.errorSummary).toBeFocused();
    await expect(newApplicationPage.fieldError("legalName")).toHaveText("Legal name must be 2 to 120 characters.");
    await expect(newApplicationPage.fieldError("businessNumber")).toHaveText("Business number must be exactly 9 digits.");
    await expect(newApplicationPage.fieldError("activities")).toHaveText("Select at least one payment activity.");
    await expect(newApplicationPage.errorSummary.getByRole("link")).toHaveCount(6);
  });

  test("safeguarding question appears only when 'Holding funds' is selected @regression", async ({ page, newApplicationPage }) => {
    await newApplicationPage.open();
    await expect(newApplicationPage.safeguarding).toBeHidden();
    await page.getByRole("checkbox", { name: "Holding funds" }).check();
    await expect(newApplicationPage.safeguarding).toBeVisible();
    await page.getByRole("checkbox", { name: "Holding funds" }).uncheck();
    await expect(newApplicationPage.safeguarding).toBeHidden();
  });

  test("duplicate business number is reported on the form @regression", async ({ newApplicationPage, analystApi }) => {
    const existing = await analystApi.createOk(buildApplication());
    await newApplicationPage.open();
    await newApplicationPage.fill(buildApplication({ businessNumber: existing.businessNumber }));
    await newApplicationPage.submitForm();
    await expect(newApplicationPage.fieldError("businessNumber")).toContainText("already exists");
  });

  test("search and status filter narrow the list @regression", async ({ applicationsPage, analystApi }) => {
    const app = await analystApi.createOk(buildApplication());
    await applicationsPage.open();
    await applicationsPage.searchFor(app.businessNumber);
    await expect(applicationsPage.rows).toHaveCount(1);
    await expect(applicationsPage.resultCount).toHaveText("1 application");
    await expect(applicationsPage.row(app.legalName)).toContainText("Submitted");

    await applicationsPage.searchFor("Prairie");
    await applicationsPage.filterByStatus("Approved");
    await expect(applicationsPage.rows).toHaveCount(1);
    await expect(applicationsPage.rows.first()).toContainText("Prairie Transfer Co.");
  });

  test("API failure is handled: list shows nothing broken when the server errors @regression", async ({ page, applicationsPage }) => {
    // Network mocking: simulate a 500 from the back end and check the page does not crash.
    await page.route("**/api/applications?**", (route) => route.fulfill({ status: 500, json: { error: "Internal error" } }));
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/index.html");
    await expect(applicationsPage.heading).toBeVisible();
    await expect(applicationsPage.rows).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("user-entered text is escaped (no script injection) @regression", async ({ page, analystApi, applicationsPage }) => {
    const app = await analystApi.createOk(buildApplication({ legalName: `<img src=x onerror="window.__xss=1">Evil Co` }));
    await applicationsPage.open();
    await applicationsPage.searchFor(app.businessNumber);
    await expect(applicationsPage.rows.first()).toContainText("<img src=x");
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
  });
});
