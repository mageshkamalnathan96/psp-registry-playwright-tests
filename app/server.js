// PSP Registry: a small, fictional web app + REST API used as the system under test.
// Not affiliated with any real organization. All data is invented.
const crypto = require("crypto");
const path = require("path");
const express = require("express");
const rules = require("./validation");

const TEST_MODE = process.env.TEST_MODE === "1";
const PORT = Number(process.env.PORT || 3000);

// Demo users for local testing only.
const USERS = {
  "analyst@demo.test": { password: "Demo#Analyst1", role: "analyst", name: "Alex Analyst" },
  "reviewer@demo.test": { password: "Demo#Reviewer1", role: "reviewer", name: "Riley Reviewer" },
};

let db;
const tokens = new Map();

function seed() {
  let nextId = 1001;
  db = { applications: [], nextId: () => nextId++ };
  const now = Date.now();
  const sample = [
    ["Maple Leaf Payments Inc.", "123456789", "ops@mapleleafpay.example", "ON", ["Holding funds", "Initiation of electronic funds transfers"], "Trust account", 25_000_000, "UNDER_REVIEW"],
    ["Northern Lights Wallet Ltd.", "234567891", "compliance@nlwallet.example", "BC", ["Provision or maintenance of payment accounts"], null, 800_000, "SUBMITTED"],
    ["Prairie Transfer Co.", "345678912", "info@prairietransfer.example", "AB", ["Authorization and transmission", "Clearing or settlement"], null, 4_500_000, "APPROVED"],
    ["Atlantic Remit Services", "456789123", "team@atlanticremit.example", "NS", ["Holding funds"], "Insurance or guarantee", 300_000, "REJECTED"],
  ];
  sample.forEach(([legalName, businessNumber, contactEmail, province, activities, safeguarding, annualVolumeCad, status], i) => {
    const created = new Date(now - (10 - i) * 86_400_000).toISOString();
    db.applications.push({
      id: db.nextId(), legalName, businessNumber, contactEmail, province, activities, safeguarding, annualVolumeCad,
      riskRating: rules.riskRating(activities, annualVolumeCad), status, createdBy: "analyst@demo.test", createdAt: created,
      history: [{ status: "SUBMITTED", at: created, by: "analyst@demo.test" }].concat(
        status === "SUBMITTED" ? [] : [{ status: "UNDER_REVIEW", at: created, by: "reviewer@demo.test" }],
        ["APPROVED", "REJECTED"].includes(status) ? [{ status, at: created, by: "reviewer@demo.test",
          reason: status === "REJECTED" ? "Safeguarding evidence was incomplete." : undefined }] : []),
    });
  });
}

function createApp() {
  seed();
  const app = express();
  app.use(express.json({ limit: "100kb" }));
  app.use((req, res, next) => {
    const start = process.hrtime.bigint();
    const end = res.end;
    res.end = function (...args) {
      if (!res.headersSent) res.setHeader("X-Response-Time-ms", (Number(process.hrtime.bigint() - start) / 1e6).toFixed(2));
      return end.apply(this, args);
    };
    next();
  });
  app.use(express.static(path.join(__dirname, "public")));

  const auth = (roles) => (req, res, next) => {
    const token = (req.headers.authorization || "").replace(/^Bearer /, "");
    const user = tokens.get(token);
    if (!user) return res.status(401).json({ error: "Sign in required." });
    if (roles && !roles.includes(user.role)) return res.status(403).json({ error: "You do not have permission for this action." });
    req.user = user;
    next();
  };

  app.get("/api/health", (req, res) => res.json({ status: "UP", testMode: TEST_MODE }));

  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body || {};
    const user = USERS[String(email || "").toLowerCase()];
    if (!user || user.password !== password) return res.status(401).json({ error: "Email or password is incorrect." });
    const token = crypto.randomBytes(24).toString("hex");
    tokens.set(token, { email: email.toLowerCase(), role: user.role, name: user.name });
    res.json({ token, role: user.role, name: user.name });
  });

  app.get("/api/applications", auth(), (req, res) => {
    const q = String(req.query.q || "").toLowerCase();
    const status = String(req.query.status || "");
    const rows = db.applications
      .filter((a) => !status || a.status === status)
      .filter((a) => !q || a.legalName.toLowerCase().includes(q) || a.businessNumber.includes(q))
      .sort((a, b) => b.id - a.id);
    res.json({ count: rows.length, items: rows });
  });

  app.get("/api/applications/:id", auth(), (req, res) => {
    const a = db.applications.find((x) => x.id === Number(req.params.id));
    if (!a) return res.status(404).json({ error: "Application not found." });
    res.json(a);
  });

  app.post("/api/applications", auth(["analyst", "reviewer"]), (req, res) => {
    const errors = rules.validateApplication(req.body);
    if (Object.keys(errors).length) return res.status(422).json({ error: "Please correct the highlighted fields.", errors });
    const b = req.body;
    if (db.applications.some((a) => a.businessNumber === String(b.businessNumber))) {
      return res.status(409).json({ error: "An application with this business number already exists." });
    }
    const now = new Date().toISOString();
    const activities = b.activities;
    const a = {
      id: db.nextId(), legalName: b.legalName.trim(), businessNumber: String(b.businessNumber), contactEmail: b.contactEmail,
      province: b.province, activities, safeguarding: activities.includes("Holding funds") ? b.safeguarding : null,
      annualVolumeCad: Number(b.annualVolumeCad), riskRating: rules.riskRating(activities, b.annualVolumeCad),
      status: "SUBMITTED", createdBy: req.user.email, createdAt: now,
      history: [{ status: "SUBMITTED", at: now, by: req.user.email }],
    };
    db.applications.push(a);
    res.status(201).json(a);
  });

  app.patch("/api/applications/:id/status", auth(["reviewer"]), (req, res) => {
    const a = db.applications.find((x) => x.id === Number(req.params.id));
    if (!a) return res.status(404).json({ error: "Application not found." });
    const { status, reason } = req.body || {};
    const check = rules.checkTransition(a.status, status, reason);
    if (!check.ok) return res.status(check.code).json({ error: check.message });
    a.status = status;
    a.history.push({ status, at: new Date().toISOString(), by: req.user.email, reason: reason || undefined });
    res.json(a);
  });

  app.post("/api/test/reset", (req, res) => {
    if (!TEST_MODE) return res.status(403).json({ error: "Reset is only available in test mode." });
    seed();
    res.json({ status: "reset", count: db.applications.length });
  });

  app.use("/api", (req, res) => res.status(404).json({ error: "Not found." }));
  return app;
}

if (require.main === module) {
  createApp().listen(PORT, () => console.log(`PSP Registry running on http://localhost:${PORT} (test mode: ${TEST_MODE})`));
}

module.exports = { createApp };
