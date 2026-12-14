import { expect, type Page, type Locator } from "@playwright/test";

export class ApplicationsPage {
  readonly heading: Locator;
  readonly search: Locator;
  readonly statusFilter: Locator;
  readonly resultCount: Locator;
  readonly rows: Locator;
  readonly newApplication: Locator;
  readonly signOut: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { name: "Registration applications" });
    this.search = page.getByLabel("Search by name or business number");
    this.statusFilter = page.getByLabel("Status");
    this.resultCount = page.locator("#resultCount");
    this.rows = page.locator("#rows tr");
    this.newApplication = page.getByRole("link", { name: "New application" });
    this.signOut = page.getByRole("button", { name: "Sign out" });
  }

  async open() {
    await this.page.goto("/index.html");
    await expect(this.heading).toBeVisible();
    await expect(this.resultCount).toHaveText(/\d+ applications?/);
  }

  async searchFor(text: string) {
    const response = this.page.waitForResponse((r) => r.url().includes("/api/applications?") && r.url().includes(encodeURIComponent(text)));
    await this.search.fill(text);
    await response;
  }

  async filterByStatus(label: string) {
    const response = this.page.waitForResponse((r) => r.url().includes("/api/applications?"));
    await this.statusFilter.selectOption({ label });
    await response;
  }

  row(name: string) { return this.rows.filter({ hasText: name }); }

  async openApplication(name: string) {
    await this.page.getByRole("link", { name }).click();
  }
}
