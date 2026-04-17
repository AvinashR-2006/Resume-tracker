const express = require("express");
const { and, eq, sql } = require("drizzle-orm");
const { db } = require("../db/client");
const { companies } = require("../db/schema");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

function inferPrepType(name) {
  const lower = String(name || "").toLowerCase();
  if (["amazon", "google", "microsoft", "flipkart", "atlassian"].some((item) => lower.includes(item))) {
    return "DSA heavy — focus LeetCode hard";
  }
  if (["tcs", "infosys", "wipro", "accenture", "cognizant"].some((item) => lower.includes(item))) {
    return "Aptitude + easy coding";
  }
  return "Project portfolio + system design basics";
}

router.post("/", requireAuth, async (req, res) => {
  const payload = {
    userId: req.user.id,
    name: req.body.name,
    role: req.body.role || "",
    email: req.body.email || "",
    phone: req.body.phone || "",
    ctc: req.body.ctc || "",
    eligibility: req.body.eligibility || "",
    visitDate: req.body.visit_date || "",
    status: req.body.status || "not_started",
    targeting: Boolean(req.body.targeting),
    prepType: inferPrepType(req.body.name)
  };

  await db.insert(companies).values(payload);
  const [createdCompany] = await db.select().from(companies).where(eq(companies.userId, req.user.id)).orderBy(sql`${companies.id} desc`).limit(1);
  res.json({ ok: true, id: createdCompany?.id, prep_type: payload.prepType });
});

router.get("/", requireAuth, async (req, res) => {
  const rows = await db.select().from(companies).where(eq(companies.userId, req.user.id));
  res.json({ companies: rows });
});

router.patch("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const updates = {
    name: req.body.name,
    role: req.body.role,
    email: req.body.email,
    phone: req.body.phone,
    ctc: req.body.ctc,
    eligibility: req.body.eligibility,
    visitDate: req.body.visit_date,
    status: req.body.status,
    targeting: req.body.targeting,
    prepType: inferPrepType(req.body.name)
  };

  await db.update(companies).set(updates).where(and(eq(companies.id, id), eq(companies.userId, req.user.id)));
  res.json({ ok: true, prep_type: updates.prepType });
});

module.exports = router;
