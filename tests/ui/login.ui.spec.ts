import { test, expect } from "../support/fixtures";
import { USERS } from "../support/data";

test.describe("Sign in @ui", () => {
  test("analyst signs in through the form and lands on the list @smoke", async ({ page, loginPage, applicationsPage }) => {
    await loginPage.open();
    await loginPage.signIn(USERS.analyst.email, USERS.analyst.password);
    await expect(page).toHaveURL(/index\.html/);
    await expect(applicationsPage.heading).toBeVisible();
    await expect(page.locator("#who")).toHaveText("Alex Analyst (analyst)");
  });

  test("wrong password shows an accessible error and stays on the page @regression", async ({ page, loginPage }) => {
    await loginPage.open();
    await loginPage.signIn(USERS.analyst.email, "wrong-password");
    await expect(loginPage.error).toHaveText("Email or password is incorrect.");
    await expect(page).toHaveURL(/login\.html/);
  });

  test("pages redirect to sign in when there is no session @regression", async ({ page }) => {
    await page.goto("/new.html");
    await expect(page).toHaveURL(/login\.html/);
  });

  test("sign out clears the session @regression", async ({ page, signInAs, applicationsPage }) => {
    await signInAs("analyst");
    await applicationsPage.open();
    await applicationsPage.signOut.click();
    await expect(page).toHaveURL(/login\.html/);
    await page.goto("/index.html");
    await expect(page).toHaveURL(/login\.html/);
  });
});
