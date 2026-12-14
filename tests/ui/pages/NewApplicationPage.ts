import { expect, type Page, type Locator } from "@playwright/test";
import type { ApplicationInput } from "../../support/data";

const PROVINCE_NAMES: Record<string, string> = { ON: "Ontario", BC: "British Columbia", AB: "Alberta", QC: "Quebec", NS: "Nova Scotia" };

export class NewApplicationPage {
  readonly heading: Locator;
  readonly submit: Locator;
  readonly errorSummary: Locator;
  readonly safeguarding: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { name: "New registration application" });
    this.submit = page.getByRole("button", { name: "Submit application" });
    this.errorSummary = page.getByRole("alert");
    this.safeguarding = page.getByLabel("How are end-user funds safeguarded?");
  }

  async open() {
    await this.page.goto("/new.html");
    await expect(this.heading).toBeVisible();
  }

  async fill(app: Partial<ApplicationInput>) {
    if (app.legalName !== undefined) await this.page.getByLabel("Legal name").fill(app.legalName);
    if (app.businessNumber !== undefined) await this.page.getByLabel("Business number").fill(app.businessNumber);
    if (app.contactEmail !== undefined) await this.page.getByLabel("Contact email").fill(app.contactEmail);
    if (app.province) await this.page.getByLabel("Province or territory").selectOption({ label: PROVINCE_NAMES[app.province] ?? app.province });
    for (const activity of app.activities ?? []) await this.page.getByRole("checkbox", { name: activity }).check();
    if (app.safeguarding) await this.safeguarding.selectOption(app.safeguarding);
    if (app.annualVolumeCad !== undefined) await this.page.getByLabel("Annual transaction volume (CAD)").fill(String(app.annualVolumeCad));
  }

  async submitForm() { await this.submit.click(); }

  fieldError(field: string) { return this.page.locator(`#${field}-error`); }
}
