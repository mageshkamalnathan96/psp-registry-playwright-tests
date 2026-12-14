// Business rules for the (fictional) PSP Registry demo app.
// Pure functions, so they are unit tested first (TDD) in tests/unit/validation.test.js.

const ACTIVITIES = [
  "Provision or maintenance of payment accounts",
  "Holding funds",
  "Initiation of electronic funds transfers",
  "Authorization and transmission",
  "Clearing or settlement",
];
const SAFEGUARDING = ["Trust account", "Insurance or guarantee"];
const PROVINCES = ["AB", "BC", "MB", "NB", "NL", "NS", "NT", "NU", "ON", "PE", "QC", "SK", "YT"];

const STATUSES = ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED"];
const TRANSITIONS = {
  SUBMITTED: ["UNDER_REVIEW"],
  UNDER_REVIEW: ["APPROVED", "REJECTED"],
  APPROVED: [],
  REJECTED: [],
};

function validateApplication(input) {
  const errors = {};
  const a = input || {};
  const name = typeof a.legalName === "string" ? a.legalName.trim() : "";
  if (name.length < 2 || name.length > 120) errors.legalName = "Legal name must be 2 to 120 characters.";
  if (!/^\d{9}$/.test(String(a.businessNumber || ""))) errors.businessNumber = "Business number must be exactly 9 digits.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(a.contactEmail || ""))) errors.contactEmail = "Enter a valid email address.";
  if (!PROVINCES.includes(a.province)) errors.province = "Select a province or territory.";
  const acts = Array.isArray(a.activities) ? a.activities : [];
  if (acts.length === 0) errors.activities = "Select at least one payment activity.";
  else if (acts.some((x) => !ACTIVITIES.includes(x))) errors.activities = "Unknown payment activity.";
  if (acts.includes("Holding funds") && !SAFEGUARDING.includes(a.safeguarding)) {
    errors.safeguarding = "Choose how end-user funds are safeguarded.";
  }
  const vol = Number(a.annualVolumeCad);
  if (a.annualVolumeCad === "" || a.annualVolumeCad === undefined || !Number.isFinite(vol) || vol < 0) {
    errors.annualVolumeCad = "Annual volume must be a number of 0 or more.";
  }
  return errors;
}

// High: holds funds AND more than $10M per year. Medium: holds funds OR more than $1M. Otherwise Low.
function riskRating(activities, annualVolumeCad) {
  const holds = (activities || []).includes("Holding funds");
  const vol = Number(annualVolumeCad) || 0;
  if (holds && vol > 10_000_000) return "High";
  if (holds || vol > 1_000_000) return "Medium";
  return "Low";
}

function checkTransition(from, to, reason) {
  if (!STATUSES.includes(to)) return { ok: false, code: 422, message: `Unknown status ${to}.` };
  if (!TRANSITIONS[from].includes(to)) return { ok: false, code: 409, message: `Cannot move from ${from} to ${to}.` };
  if (to === "REJECTED" && (typeof reason !== "string" || reason.trim().length < 10)) {
    return { ok: false, code: 422, message: "A rejection reason of at least 10 characters is required." };
  }
  return { ok: true };
}

module.exports = { ACTIVITIES, SAFEGUARDING, PROVINCES, STATUSES, TRANSITIONS, validateApplication, riskRating, checkTransition };
