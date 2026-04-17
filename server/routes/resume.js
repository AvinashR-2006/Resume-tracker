const express = require("express");
const multer = require("multer");
const { and, eq, sql } = require("drizzle-orm");
const { analyzeResume } = require("../ai/resumeAnalysis");
const { db } = require("../db/client");
const { resumeAnalysis, tasks } = require("../db/schema");
const { requireAuth } = require("../middleware/auth");
const { generateAndStoreSuggestions } = require("./tasks");
const { parseResume } = require("../utils/resumeParser");
const { seedResumeBaseScore } = require("../utils/taskEngine");
const { PRIORITY_POINTS, getTodayKey } = require("../../shared/contracts");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

router.post("/upload", requireAuth, upload.single("resume"), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "Please upload a PDF or DOCX resume file." });
      return;
    }

    const rawText = await parseResume(req.file);
    const analysis = await analyzeResume(rawText);

    const existing = await db.select().from(resumeAnalysis).where(eq(resumeAnalysis.userId, req.user.id));
    if (existing.length > 0) {
      await db.delete(resumeAnalysis).where(eq(resumeAnalysis.userId, req.user.id));
    }

    await db.insert(resumeAnalysis).values({
      userId: req.user.id,
      rawText,
      analysisJson: JSON.stringify(analysis)
    });

    await seedResumeBaseScore(req.user.id, analysis);
    await generateAndStoreSuggestions(req.user.id, getTodayKey());

    res.json({ analysis });
  } catch (error) {
    next(error);
  }
});

router.get("/analysis", requireAuth, async (req, res) => {
  const [row] = await db
    .select()
    .from(resumeAnalysis)
    .where(eq(resumeAnalysis.userId, req.user.id))
    .orderBy(sql`${resumeAnalysis.uploadedAt} desc`)
    .limit(1);

  res.json({
    analysis: row ? JSON.parse(row.analysisJson) : null
  });
});

router.post("/analysis/action-item", requireAuth, async (req, res) => {
  const { task, priority, category } = req.body;
  const points = PRIORITY_POINTS[priority] || 10;

  await db.insert(tasks).values({
    userId: req.user.id,
    taskName: task,
    description: "Added from resume analysis.",
    category: category === "projects" ? "project" : category === "general" ? "other" : category,
    points,
    source: "resume_action",
    repeatType: "once",
    isActive: true,
    sourceRef: "resume-analysis"
  });

  const [createdTask] = await db.select().from(tasks).where(eq(tasks.userId, req.user.id)).orderBy(sql`${tasks.id} desc`).limit(1);

  res.json({ ok: true, taskId: createdTask?.id });
});

module.exports = router;
