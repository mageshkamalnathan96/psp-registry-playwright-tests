import Ajv from "ajv";

// JSON Schemas are the API contract. A contract test fails if a field is renamed, dropped or changes type.
const historyEntry = {
  type: "object",
  required: ["status", "at", "by"],
  properties: {
    status: { enum: ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED"] },
    at: { type: "string" },
    by: { type: "string" },
    reason: { type: "string" },
  },
};

export const applicationSchema = {
  type: "object",
  required: ["id", "legalName", "businessNumber", "contactEmail", "province", "activities", "safeguarding",
    "annualVolumeCad", "riskRating", "status", "createdBy", "createdAt", "history"],
  additionalProperties: false,
  properties: {
    id: { type: "integer", minimum: 1 },
    legalName: { type: "string", minLength: 2, maxLength: 120 },
    businessNumber: { type: "string", pattern: "^\\d{9}$" },
    contactEmail: { type: "string" },
    province: { type: "string", minLength: 2, maxLength: 2 },
    activities: { type: "array", minItems: 1, items: { type: "string" } },
    safeguarding: { type: ["string", "null"] },
    annualVolumeCad: { type: "number", minimum: 0 },
    riskRating: { enum: ["Low", "Medium", "High"] },
    status: { enum: ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED"] },
    createdBy: { type: "string" },
    createdAt: { type: "string" },
    history: { type: "array", minItems: 1, items: historyEntry },
  },
};

export const listSchema = {
  type: "object",
  required: ["count", "items"],
  properties: { count: { type: "integer", minimum: 0 }, items: { type: "array", items: applicationSchema } },
};

export const errorSchema = {
  type: "object",
  required: ["error"],
  properties: { error: { type: "string", minLength: 1 }, errors: { type: "object", additionalProperties: { type: "string" } } },
};

const ajv = new Ajv({ allErrors: true });
export function validateSchema(schema: object, data: unknown): string[] {
  const check = ajv.compile(schema);
  return check(data) ? [] : (check.errors || []).map((e) => `${e.instancePath || "(root)"} ${e.message}`);
}
