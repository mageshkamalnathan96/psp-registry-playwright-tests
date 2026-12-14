import { expect, type Page, type Locator } from "@playwright/test";

export class ApplicationDetailPage {
  readonly title: Locator;
  readonly statusBadge: Locator;
  readonly riskRating: Locator;
  readonly notice: Locator;
  readonly history: Locator;
  readonly reviewCard: Locator;
  readonly startReview: Locator;
  readonly approve: Locator;
  readonly reject: Locator;
  readonly reason: Locator;
  readonly reviewError: Locator;

  constructor(private readonly page: Page) {
    this.title = page.locator("#title");
    this.statusBadge = page.locator("#title [data-testid=status-badge]");
    this.riskRating = page.getByTestId("risk-rating");
    this.notice = page.getByRole("status");
    this.history = page.locator("#history li");
    this.reviewCard = page.getByRole("region", { name: "Review decision" });
    this.startReview = page.getByRole("button", { name: "Start review" });
    this.approve = page.getByRole("button", { name: "Approve" });
    this.reject = page.getByRole("button", { name: "Reject" });
    this.reason = page.getByLabel("Rejection reason");
    this.reviewError = page.locator("#reviewError");
  }

  async open(id: number) {
    await this.page.goto(`/application.html?id=${id}`);
    await expect(this.statusBadge).toBeVisible();
  }

  detail(label: string) {
    return this.page.locator("dl.details dt", { hasText: label }).locator("xpath=following-sibling::dd[1]");
  }
}
