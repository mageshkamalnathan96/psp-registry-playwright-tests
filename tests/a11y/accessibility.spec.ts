import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "../support/fixtures";
import { buildApplication } from "../support/data";

// Automated WCAG 2.1 A/AA checks with axe-core, plus keyboard checks axe cannot do.
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function scan(page: any) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s) - ${v.help}`);
  expect(summary, summary.join("\n")).toEqual([]);
}

test.describe("Accessibility (WCAG 2.1 AA) @a11y", () => {
  test("sign-in page has no violations", async ({ page }) => {
    await page.goto("/login.html");
    await scan(page);
  });

  test("applications list has no violations", async ({ page, signInAs, applicationsPage }) => {
    await signInAs("analyst");
    await applicationsPage.open();
    await scan(page);
  });

  test("new application form has no violations, including the error state", async ({ page, signInAs, newApplicationPage }) => {
    await signInAs("analyst");
    await newApplicationPage.open();
    await scan(page);
    await newApplicationPage.submitForm();
    await expect(newApplicationPage.errorSummary).toBeVisible();
    await scan(page);
  });

  test("application detail page (reviewer view) has no violations", async ({ page, signInAs, detailPage, analystApi }) => {
    const app = await analystApi.createOk(buildApplication());
    await signInAs("reviewer");
    await detailPage.open(app.id);
    await scan(page);
  });

  test("keyboard only: skip link and form can be used without a mouse", async ({ page }) => {
    await page.goto("/login.html");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Email")).toBeFocused();
    await page.keyboard.type("analyst@demo.test");
    await page.keyboard.press("Tab");
    await page.keyboard.type("Demo#Analyst1");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/index\.html/);
  });

  test("error summary links move focus to the field with the problem", async ({ page, signInAs, newApplicationPage }) => {
    await signInAs("analyst");
    await newApplicationPage.open();
    await newApplicationPage.submitForm();
    await newApplicationPage.errorSummary.getByRole("link", { name: /Business number/ }).click();
    await expect(page.getByLabel("Business number")).toBeFocused();
    await expect(page.getByLabel("Business number")).toHaveAttribute("aria-invalid", "true");
  });
});
