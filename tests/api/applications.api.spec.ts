import { test, expect } from "../support/fixtures";
import { buildApplication } from "../support/data";
import { applicationSchema, errorSchema, listSchema, validateSchema } from "../support/schemas";

test.describe("Applications API @api", () => {
  test("creates an application and returns it with a server-generated ID @smoke", async ({ analystApi }) => {
    const input = buildApplication();
    const res = await analystApi.create(input);
    expect(res.status()).toBe(201);
    const created = await res.json();
    expect(validateSchema(applicationSchema, created)).toEqual([]);
    expect(created).toMatchObject({ ...input, status: "SUBMITTED", riskRating: "Low", createdBy: "analyst@demo.test" });
    expect(created.history).toHaveLength(1);

    const fetched = await (await analystApi.get(created.id)).json();
    expect(fetched).toEqual(created);
  });

  test("list response matches the contract and supports search @regression", async ({ analystApi }) => {
    const app = await analystApi.createOk(buildApplication());
    const res = await analystApi.list({ q: app.businessNumber });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(validateSchema(listSchema, body)).toEqual([]);
    expect(body.count).toBe(1);
    expect(body.items[0].id).toBe(app.id);
  });

  test("filters by status and search is case-insensitive @regression", async ({ analystApi }) => {
    const approved = await (await analystApi.list({ status: "APPROVED" })).json();
    expect(approved.items.length).toBeGreaterThan(0);
    expect(approved.items.every((a: any) => a.status === "APPROVED")).toBe(true);
    const byName = await (await analystApi.list({ q: "MAPLE LEAF" })).json();
    expect(byName.items.map((a: any) => a.legalName)).toContain("Maple Leaf Payments Inc.");
  });

  test("returns 404 for an unknown application @regression", async ({ analystApi }) => {
    const res = await analystApi.get(999999);
    expect(res.status()).toBe(404);
    expect(validateSchema(errorSchema, await res.json())).toEqual([]);
  });

  test("rejects a duplicate business number with 409 @regression", async ({ analystApi }) => {
    const input = buildApplication();
    await analystApi.createOk(input);
    const res = await analystApi.create({ ...input, legalName: "Another Name Ltd." });
    expect(res.status()).toBe(409);
    expect((await res.json()).error).toContain("already exists");
  });

  // Data-driven negative tests: one row per business rule.
  const invalidCases: Array<{ name: string; patch: Record<string, unknown>; field: string }> = [
    { name: "legal name too short", patch: { legalName: "A" }, field: "legalName" },
    { name: "legal name too long", patch: { legalName: "A".repeat(121) }, field: "legalName" },
    { name: "business number with 8 digits", patch: { businessNumber: "12345678" }, field: "businessNumber" },
    { name: "business number with letters", patch: { businessNumber: "12345678X" }, field: "businessNumber" },
    { name: "invalid email", patch: { contactEmail: "qa-at-example" }, field: "contactEmail" },
    { name: "unknown province", patch: { province: "ZZ" }, field: "province" },
    { name: "no activities", patch: { activities: [] }, field: "activities" },
    { name: "unknown activity", patch: { activities: ["Crypto mining"] }, field: "activities" },
    { name: "holds funds without safeguarding", patch: { activities: ["Holding funds"], safeguarding: null }, field: "safeguarding" },
    { name: "negative volume", patch: { annualVolumeCad: -5 }, field: "annualVolumeCad" },
    { name: "non-numeric volume", patch: { annualVolumeCad: "lots" }, field: "annualVolumeCad" },
  ];
  for (const c of invalidCases) {
    test(`returns 422 for ${c.name} @regression`, async ({ analystApi }) => {
      const res = await analystApi.create(buildApplication(c.patch as any));
      expect(res.status()).toBe(422);
      const body = await res.json();
      expect(validateSchema(errorSchema, body)).toEqual([]);
      expect(Object.keys(body.errors)).toEqual([c.field]);
    });
  }

  // Boundary-value analysis on the risk rating thresholds.
  const riskCases = [
    { activities: ["Holding funds"], safeguarding: "Trust account", annualVolumeCad: 10_000_001, expected: "High" },
    { activities: ["Holding funds"], safeguarding: "Trust account", annualVolumeCad: 10_000_000, expected: "Medium" },
    { activities: ["Clearing or settlement"], safeguarding: null, annualVolumeCad: 1_000_001, expected: "Medium" },
    { activities: ["Clearing or settlement"], safeguarding: null, annualVolumeCad: 1_000_000, expected: "Low" },
  ];
  for (const c of riskCases) {
    test(`risk rating is ${c.expected} for ${c.activities[0]} at $${c.annualVolumeCad} @regression`, async ({ analystApi }) => {
      const { expected, ...patch } = c;
      const app = await analystApi.createOk(buildApplication(patch));
      expect(app.riskRating).toBe(expected);
    });
  }

  test("safeguarding is dropped when the provider does not hold funds @regression", async ({ analystApi }) => {
    const app = await analystApi.createOk(buildApplication({ safeguarding: "Trust account" }));
    expect(app.safeguarding).toBeNull();
  });

  test("responses carry a timing header for monitoring @regression", async ({ analystApi }) => {
    const res = await analystApi.list();
    expect(Number(res.headers()["x-response-time-ms"])).toBeGreaterThanOrEqual(0);
  });
});
