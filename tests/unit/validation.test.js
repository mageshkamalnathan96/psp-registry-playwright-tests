// Unit tests for business rules (written first, TDD style). Run: npm run test:unit
const test = require("node:test");
const assert = require("node:assert/strict");
const { validateApplication, riskRating, checkTransition } = require("../../app/validation");

const valid = () => ({
  legalName: "Test Payments Inc.",
  businessNumber: "987654321",
  contactEmail: "qa@test-payments.example",
  province: "ON",
  activities: ["Initiation of electronic funds transfers"],
  safeguarding: null,
  annualVolumeCad: 500000,
});

test("a complete application has no errors", () => {
  assert.deepEqual(validateApplication(valid()), {});
});

test("business number must be exactly 9 digits", () => {
  for (const bn of ["12345678", "1234567890", "12345678A", "", null]) {
    assert.ok(validateApplication({ ...valid(), businessNumber: bn }).businessNumber, `expected error for ${bn}`);
  }
});

test("legal name boundaries: 2 and 120 characters pass, 1 and 121 fail", () => {
  assert.equal(validateApplication({ ...valid(), legalName: "AB" }).legalName, undefined);
  assert.equal(validateApplication({ ...valid(), legalName: "A".repeat(120) }).legalName, undefined);
  assert.ok(validateApplication({ ...valid(), legalName: "A" }).legalName);
  assert.ok(validateApplication({ ...valid(), legalName: "A".repeat(121) }).legalName);
  assert.ok(validateApplication({ ...valid(), legalName: "   " }).legalName);
});

test("email, province and activities are validated", () => {
  assert.ok(validateApplication({ ...valid(), contactEmail: "not-an-email" }).contactEmail);
  assert.ok(validateApplication({ ...valid(), province: "XX" }).province);
  assert.ok(validateApplication({ ...valid(), activities: [] }).activities);
  assert.ok(validateApplication({ ...valid(), activities: ["Crypto mining"] }).activities);
});

test("safeguarding is required only when the provider holds funds", () => {
  const holds = { ...valid(), activities: ["Holding funds"] };
  assert.ok(validateApplication(holds).safeguarding);
  assert.equal(validateApplication({ ...holds, safeguarding: "Trust account" }).safeguarding, undefined);
  assert.equal(validateApplication(valid()).safeguarding, undefined);
});

test("annual volume must be a non-negative number", () => {
  assert.equal(validateApplication({ ...valid(), annualVolumeCad: 0 }).annualVolumeCad, undefined);
  for (const v of [-1, "abc", "", undefined]) {
    assert.ok(validateApplication({ ...valid(), annualVolumeCad: v }).annualVolumeCad, `expected error for ${v}`);
  }
});

test("risk rating boundaries", () => {
  assert.equal(riskRating(["Holding funds"], 10_000_001), "High");
  assert.equal(riskRating(["Holding funds"], 10_000_000), "Medium");
  assert.equal(riskRating(["Clearing or settlement"], 1_000_001), "Medium");
  assert.equal(riskRating(["Clearing or settlement"], 1_000_000), "Low");
});

test("status workflow allows only valid transitions", () => {
  assert.ok(checkTransition("SUBMITTED", "UNDER_REVIEW").ok);
  assert.ok(checkTransition("UNDER_REVIEW", "APPROVED").ok);
  assert.equal(checkTransition("SUBMITTED", "APPROVED").code, 409);
  assert.equal(checkTransition("APPROVED", "REJECTED", "Changed our mind entirely").code, 409);
  assert.equal(checkTransition("UNDER_REVIEW", "PAUSED").code, 422);
});

test("rejection needs a reason of at least 10 characters", () => {
  assert.equal(checkTransition("UNDER_REVIEW", "REJECTED", "too short").code, 422);
  assert.ok(checkTransition("UNDER_REVIEW", "REJECTED", "Missing safeguarding evidence").ok);
});
