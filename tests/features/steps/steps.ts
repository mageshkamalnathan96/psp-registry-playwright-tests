import { createBdd } from "playwright-bdd";
import { test, expect } from "../../support/fixtures";
import { buildApplication, type Role } from "../../support/data";

const { Given, When, Then } = createBdd(test);

// ---------- Shared ----------
Given("I am signed in as a(n) {string}", async ({ signInAs }, role: string) => {
  await signInAs(role as Role);
});

Then("the application status is {string}", async ({ detailPage }, label: string) => {
  await expect(detailPage.statusBadge).toHaveText(label);
});

// ---------- Registration ----------
When("I start a new application", async ({ newApplicationPage }) => {
  await newApplicationPage.open();
});

When("I enter a valid application that holds funds with {string} safeguarding and annual volume {int}",
  async ({ newApplicationPage, ctx }, safeguarding: string, volume: number) => {
    ctx.input = buildApplication({ activities: ["Holding funds"], safeguarding, annualVolumeCad: volume });
    await newApplicationPage.fill(ctx.input);
  });

When("I submit the application", async ({ newApplicationPage }) => {
  await newApplicationPage.submitForm();
});

Then("I see the confirmation {string}", async ({ detailPage, page, ctx }, text: string) => {
  await expect(detailPage.notice).toHaveText(text);
  ctx.id = new URL(page.url()).searchParams.get("id");
});

Then("the risk rating is {string}", async ({ detailPage }, rating: string) => {
  await expect(detailPage.riskRating).toHaveText(rating);
});

Then("the API returns the application with status {string}", async ({ analystApi, ctx }, status: string) => {
  const body = await (await analystApi.get(ctx.id)).json();
  expect(body).toMatchObject({ businessNumber: ctx.input.businessNumber, status });
});

When("I submit through the API an application with activity {string} and annual volume {int}",
  async ({ analystApi, ctx }, activity: string, volume: number) => {
    const safeguarding = activity === "Holding funds" ? "Insurance or guarantee" : null;
    ctx.created = await analystApi.createOk(buildApplication({ activities: [activity], safeguarding, annualVolumeCad: volume }));
  });

Then("the stored risk rating is {string}", async ({ ctx }, rating: string) => {
  expect(ctx.created.riskRating).toBe(rating);
});

Then("I see the error summary", async ({ newApplicationPage }) => {
  await expect(newApplicationPage.errorSummary).toBeVisible();
});

Then("the field {string} shows {string}", async ({ newApplicationPage }, field: string, message: string) => {
  await expect(newApplicationPage.fieldError(field)).toHaveText(message);
});

// ---------- Review ----------
Given("an application has been submitted", async ({ analystApi, ctx }) => {
  ctx.app = await analystApi.createOk(buildApplication());
});

Given("the application is under review", async ({ reviewerApi, ctx }) => {
  const res = await reviewerApi.setStatus(ctx.app.id, "UNDER_REVIEW");
  expect(res.status()).toBe(200);
});

When("I open the application", async ({ detailPage, ctx }) => {
  await detailPage.open(ctx.app.id);
});

When("I start the review", async ({ detailPage }) => {
  await detailPage.startReview.click();
  await expect(detailPage.statusBadge).toHaveText("Under review");
});

When("I approve the application", async ({ detailPage }) => {
  await detailPage.approve.click();
});

When("I reject the application with the reason {string}", async ({ detailPage }, reason: string) => {
  await detailPage.reason.fill(reason);
  await detailPage.reject.click();
});

Then("the history shows {int} entries", async ({ detailPage }, count: number) => {
  await expect(detailPage.history).toHaveCount(count);
});

Then("the latest history entry mentions {string}", async ({ detailPage }, text: string) => {
  await expect(detailPage.history.last()).toContainText(text);
});

When("I try through the API to change the status to {string}", async ({ reviewerApi, ctx }, status: string) => {
  ctx.response = await reviewerApi.setStatus(ctx.app.id, status);
});

Then("the API responds with status code {int}", async ({ ctx }, code: number) => {
  expect(ctx.response.status()).toBe(code);
});
