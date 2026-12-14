import { test as base } from "playwright-bdd";
import { RegistryApi } from "./api-client";
import { LoginPage } from "../ui/pages/LoginPage";
import { ApplicationsPage } from "../ui/pages/ApplicationsPage";
import { NewApplicationPage } from "../ui/pages/NewApplicationPage";
import { ApplicationDetailPage } from "../ui/pages/ApplicationDetailPage";
import type { Role } from "./data";

type Fixtures = {
  analystApi: RegistryApi;
  reviewerApi: RegistryApi;
  loginPage: LoginPage;
  applicationsPage: ApplicationsPage;
  newApplicationPage: NewApplicationPage;
  detailPage: ApplicationDetailPage;
  signInAs: (role: Role) => Promise<void>;
  ctx: Record<string, any>;
};

// Shared fixtures for API, UI and BDD tests (Page Object Model + API client).
export const test = base.extend<Fixtures>({
  analystApi: async ({ request }, use) => { const api = new RegistryApi(request); await api.login("analyst"); await use(api); },
  reviewerApi: async ({ request }, use) => { const api = new RegistryApi(request); await api.login("reviewer"); await use(api); },
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  applicationsPage: async ({ page }, use) => use(new ApplicationsPage(page)),
  newApplicationPage: async ({ page }, use) => use(new NewApplicationPage(page)),
  detailPage: async ({ page }, use) => use(new ApplicationDetailPage(page)),
  // Fast sign-in: get a token through the API, then seed the browser session (skips the login form).
  signInAs: async ({ page, request }, use) => {
    await use(async (role: Role) => {
      const api = new RegistryApi(request);
      const session = await api.login(role);
      await page.goto("/login.html");
      await page.evaluate((s) => sessionStorage.setItem("psp-session", JSON.stringify(s)), session);
    });
  },
  ctx: async ({}, use) => use({}),
});

export { expect } from "@playwright/test";
