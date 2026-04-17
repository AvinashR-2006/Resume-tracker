const express = require("express");
const { eq } = require("drizzle-orm");
const { db } = require("../db/client");
const { resumeScore, streaks } = require("../db/schema");
const { requireAuth } = require("../middleware/auth");
const { getScoreLevel } = require("../../shared/contracts");

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  const [score] = await db.select().from(resumeScore).where(eq(resumeScore.userId, req.user.id));
  res.json({
    score,
    level: getScoreLevel(score?.totalScore || 0)
  });
});

router.get("/streak", requireAuth, async (req, res) => {
  const [streak] = await db.select().from(streaks).where(eq(streaks.userId, req.user.id));
  res.json({ streak });
});

module.exports = router;
