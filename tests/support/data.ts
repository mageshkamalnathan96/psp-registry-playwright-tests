// Test data builders. Every application gets a unique business number so tests can run in parallel.
export const USERS = {
  analyst: { email: "analyst@demo.test", password: "Demo#Analyst1" },
  reviewer: { email: "reviewer@demo.test", password: "Demo#Reviewer1" },
} as const;
export type Role = keyof typeof USERS;

let counter = 0;
export function uniqueBusinessNumber(): string {
  counter += 1;
  const n = (Date.now() % 1_000_000) * 1000 + ((process.pid * 7 + counter * 13) % 1000);
  return String(n).padStart(9, "1").slice(-9);
}

export interface ApplicationInput {
  legalName: string;
  businessNumber: string;
  contactEmail: string;
  province: string;
  activities: string[];
  safeguarding: string | null;
  annualVolumeCad: number | string;
}

export function buildApplication(overrides: Partial<ApplicationInput> = {}): ApplicationInput {
  const bn = uniqueBusinessNumber();
  return {
    legalName: `QA Payments ${bn} Inc.`,
    businessNumber: bn,
    contactEmail: `qa+${bn}@qa-payments.example`,
    province: "ON",
    activities: ["Initiation of electronic funds transfers"],
    safeguarding: null,
    annualVolumeCad: 750_000,
    ...overrides,
  };
}
