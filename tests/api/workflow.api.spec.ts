import { test, expect } from "../support/fixtures";
import { buildApplication } from "../support/data";

test.describe("Review workflow API @api", () => {
  test("happy path: Submitted → Under review → Approved, with an audit trail @smoke", async ({ analystApi, reviewerApi }) => {
    const app = await analystApi.createOk(buildApplication());
    let res = await reviewerApi.setStatus(app.id, "UNDER_REVIEW");
    expect(res.status()).toBe(200);
    res = await reviewerApi.setStatus(app.id, "APPROVED");
    expect(res.status()).toBe(200);
    const final = await res.json();
    expect(final.status).toBe("APPROVED");
    expect(final.history.map((h: any) => h.status)).toEqual(["SUBMITTED", "UNDER_REVIEW", "APPROVED"]);
    expect(final.history.slice(1).every((h: any) => h.by === "reviewer@demo.test")).toBe(true);
  });

  test("rejection stores the reason @regression", async ({ analystApi, reviewerApi }) => {
    const app = await analystApi.createOk(buildApplication());
    await reviewerApi.setStatus(app.id, "UNDER_REVIEW");
    const res = await reviewerApi.setStatus(app.id, "REJECTED", "Incomplete ownership information");
    expect(res.status()).toBe(200);
    expect((await res.json()).history.at(-1)).toMatchObject({ status: "REJECTED", reason: "Incomplete ownership information" });
  });

  test("rejection without a meaningful reason is refused (422) @regression", async ({ analystApi, reviewerApi }) => {
    const app = await analystApi.createOk(buildApplication());
    await reviewerApi.setStatus(app.id, "UNDER_REVIEW");
    const res = await reviewerApi.setStatus(app.id, "REJECTED", "no");
    expect(res.status()).toBe(422);
    expect((await (await reviewerApi.get(app.id)).json()).status).toBe("UNDER_REVIEW");
  });

  const invalid = [
    { from: "SUBMITTED", to: "APPROVED" },
    { from: "SUBMITTED", to: "REJECTED" },
    { from: "APPROVED", to: "UNDER_REVIEW" },
  ];
  for (const t of invalid) {
    test(`cannot move from ${t.from} to ${t.to} (409) @regression`, async ({ analystApi, reviewerApi }) => {
      const app = await analystApi.createOk(buildApplication());
      if (t.from === "APPROVED") {
        await reviewerApi.setStatus(app.id, "UNDER_REVIEW");
        await reviewerApi.setStatus(app.id, "APPROVED");
      }
      const res = await reviewerApi.setStatus(app.id, t.to, "A valid looking reason here");
      expect(res.status()).toBe(409);
    });
  }

  test("an unknown status is refused (422) @regression", async ({ analystApi, reviewerApi }) => {
    const app = await analystApi.createOk(buildApplication());
    const res = await reviewerApi.setStatus(app.id, "ON_HOLD");
    expect(res.status()).toBe(422);
  });
});
