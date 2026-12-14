import { test, expect } from "../support/fixtures";
import { buildApplication } from "../support/data";

test.describe("Reviewer decisions @ui", () => {
  test("reviewer starts a review and approves, and the history updates @smoke", async ({ analystApi, signInAs, detailPage, reviewerApi }) => {
    const app = await analystApi.createOk(buildApplication()); // arrange through the API (fast, reliable)
    await signInAs("reviewer");
    await detailPage.open(app.id);

    await detailPage.startReview.click();
    await expect(detailPage.notice).toHaveText("Status changed to Under review.");
    await expect(detailPage.statusBadge).toHaveText("Under review");

    await detailPage.approve.click();
    await expect(detailPage.statusBadge).toHaveText("Approved");
    await expect(detailPage.history).toHaveCount(3);
    await expect(detailPage.reviewCard).toBeHidden();

    expect((await (await reviewerApi.get(app.id)).json()).status).toBe("APPROVED");
  });

  test("reject needs a reason; a valid reason rejects the application @regression", async ({ analystApi, reviewerApi, signInAs, detailPage }) => {
    const app = await analystApi.createOk(buildApplication());
    await reviewerApi.setStatus(app.id, "UNDER_REVIEW");
    await signInAs("reviewer");
    await detailPage.open(app.id);

    await detailPage.reject.click();
    await expect(detailPage.reviewError).toHaveText("A rejection reason of at least 10 characters is required.");
    await expect(detailPage.statusBadge).toHaveText("Under review");

    await detailPage.reason.fill("Safeguarding agreement not provided");
    await detailPage.reject.click();
    await expect(detailPage.statusBadge).toHaveText("Rejected");
    await expect(detailPage.history.last()).toContainText("Safeguarding agreement not provided");
  });

  test("analysts do not see review controls @regression", async ({ analystApi, signInAs, detailPage }) => {
    const app = await analystApi.createOk(buildApplication());
    await signInAs("analyst");
    await detailPage.open(app.id);
    await expect(detailPage.reviewCard).toBeHidden();
  });

  test("unknown application shows a clear message @regression", async ({ page, signInAs }) => {
    await signInAs("reviewer");
    await page.goto("/application.html?id=999999");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Application not found.");
  });
});
