const express = require("express");
const { and, eq, sql } = require("drizzle-orm");
const { generateWeeklyTasks } = require("../ai/taskGenerator");
const { db } = require("../db/client");
const { aiTaskSuggestions, resumeScore, taskLogs, tasks } = require("../db/schema");
const { requireAuth } = require("../middleware/auth");
const {
  getTodayTasksForUser,
  getWeakCategories,
  recalculateStreak,
  replaceSuggestion,
  updateScoreForCompletion
} = require("../utils/taskEngine");
const { getTodayKey, getWeekStart, normalizeTaskCategory, validateTaskName } = require("../../shared/contracts");

const router = express.Router();

router.get("/today", requireAuth, async (req, res) => {
  const items = await getTodayTasksForUser(req.user.id);
  res.json({ tasks: items });
});

router.post("/complete", requireAuth, async (req, res) => {
  const { task_id: taskId, note } = req.body;
  const [task] = await db.select().from(tasks).where(and(eq(tasks.id, taskId), eq(tasks.userId, req.user.id)));
  if (!task) {
    res.status(404).json({ error: "Task not found." });
    return;
  }

  const todayKey = getTodayKey();
  const existing = await db
    .select()
    .from(taskLogs)
    .where(and(eq(taskLogs.userId, req.user.id), eq(taskLogs.taskId, taskId), eq(taskLogs.completionDate, todayKey)));
  if (existing.length > 0) {
    res.status(409).json({ error: "Task already completed today." });
    return;
  }

  await db.insert(taskLogs).values({
    userId: req.user.id,
    taskId,
    note: note || "",
    pointsEarned: task.points,
    completionDate: todayKey
  });

  const score = await updateScoreForCompletion(req.user.id, task);
  const streak = await recalculateStreak(req.user.id);

  res.json({ ok: true, score, streak });
});

router.post("/manual", requireAuth, async (req, res) => {
  const { name, desc, category, points, repeat, due_date: dueDate, task_id: taskId } = req.body;
  if (!validateTaskName(name)) {
    res.status(400).json({ error: "Task name must be between 3 and 80 characters." });
    return;
  }
  if (Number(points) < 5 || Number(points) > 50) {
    res.status(400).json({ error: "Points must be between 5 and 50." });
    return;
  }

  const payload = {
    taskName: String(name).trim(),
    description: desc || "",
    category: normalizeTaskCategory(category),
    points: Number(points),
    repeatType: repeat || "once",
    dueDate: dueDate || null,
    isActive: true
  };

  if (taskId) {
    await db.update(tasks).set(payload).where(and(eq(tasks.id, taskId), eq(tasks.userId, req.user.id)));
    res.json({ ok: true, updated: true });
    return;
  }

  await db.insert(tasks).values({
    userId: req.user.id,
    source: "manual",
    ...payload
  });

  const [createdTask] = await db.select().from(tasks).where(eq(tasks.userId, req.user.id)).orderBy(sql`${tasks.id} desc`).limit(1);
  res.json({ ok: true, taskId: createdTask?.id });
});

router.delete("/:id", requireAuth, async (req, res) => {
  await db.update(tasks).set({ isActive: false }).where(and(eq(tasks.id, Number(req.params.id)), eq(tasks.userId, req.user.id)));
  res.json({ ok: true });
});

async function generateAndStoreSuggestions(userId, refreshDate) {
  const weekKey = getTodayKey(getWeekStart());
  const [scoreRow] = await db.select().from(resumeScore).where(eq(resumeScore.userId, userId));
  const weakCategories = await getWeakCategories(userId);
  const generated = await generateWeeklyTasks({
    weakCategories,
    resumeScore: scoreRow?.totalScore || 0
  });

  await db.delete(aiTaskSuggestions).where(and(eq(aiTaskSuggestions.userId, userId), eq(aiTaskSuggestions.weekKey, weekKey), eq(aiTaskSuggestions.status, "suggested")));

  for (const suggestion of generated) {
    await db.insert(aiTaskSuggestions).values({
      userId,
      suggestionJson: JSON.stringify(suggestion),
      status: "suggested",
      weekKey,
      refreshDate
    });
  }

  return generated;
}

router.get("/ai-suggestions", requireAuth, async (req, res) => {
  const weekKey = getTodayKey(getWeekStart());
  const rows = await db
    .select()
    .from(aiTaskSuggestions)
    .where(and(eq(aiTaskSuggestions.userId, req.user.id), eq(aiTaskSuggestions.weekKey, weekKey)));

  res.json({
    suggestions: rows
      .filter((row) => row.status === "suggested")
      .map((row) => ({ id: row.id, ...JSON.parse(row.suggestionJson) }))
  });
});

router.post("/ai-suggestions/refresh", requireAuth, async (req, res, next) => {
  try {
    const todayKey = getTodayKey();
    const weekKey = getTodayKey(getWeekStart());
    const rows = await db
      .select()
      .from(aiTaskSuggestions)
      .where(and(eq(aiTaskSuggestions.userId, req.user.id), eq(aiTaskSuggestions.weekKey, weekKey)));
    const already = rows.find((row) => row.refreshDate === todayKey);
    if (already) {
      res.status(429).json({ error: "Suggestions can only be refreshed once per day." });
      return;
    }

    const suggestions = await generateAndStoreSuggestions(req.user.id, todayKey);
    res.json({ suggestions });
  } catch (error) {
    next(error);
  }
});

router.post("/ai-suggestions/accept", requireAuth, async (req, res) => {
  const { suggestion_id: suggestionId } = req.body;
  const [row] = await db
    .select()
    .from(aiTaskSuggestions)
    .where(and(eq(aiTaskSuggestions.id, suggestionId), eq(aiTaskSuggestions.userId, req.user.id)));
  if (!row) {
    res.status(404).json({ error: "Suggestion not found." });
    return;
  }

  const suggestion = JSON.parse(row.suggestionJson);
  await db.insert(tasks).values({
    userId: req.user.id,
    taskName: suggestion.task_name,
    description: suggestion.description,
    category: normalizeTaskCategory(suggestion.category),
    points: suggestion.points,
    source: "ai",
    repeatType: "once",
    dueDate: null,
    isActive: true,
    sourceRef: String(suggestionId),
    metadataJson: JSON.stringify({
      difficulty: suggestion.difficulty,
      estimatedTime: suggestion.estimated_time,
      why: suggestion.why
    })
  });

  await db.update(aiTaskSuggestions).set({ status: "accepted" }).where(eq(aiTaskSuggestions.id, suggestionId));

  const [createdTask] = await db.select().from(tasks).where(eq(tasks.userId, req.user.id)).orderBy(sql`${tasks.id} desc`).limit(1);
  res.json({ ok: true, taskId: createdTask?.id });
});

router.post("/ai-suggestions/:id/dismiss", requireAuth, async (req, res, next) => {
  try {
    const suggestionId = Number(req.params.id);
    const weakCategories = await getWeakCategories(req.user.id);
    const [scoreRow] = await db.select().from(resumeScore).where(eq(resumeScore.userId, req.user.id));
    const generated = await generateWeeklyTasks({
      weakCategories,
      resumeScore: scoreRow?.totalScore || 0
    });
    const replacement = generated[0];
    await replaceSuggestion(req.user.id, suggestionId, replacement);
    res.json({ replacement });
  } catch (error) {
    next(error);
  }
});

module.exports = {
  generateAndStoreSuggestions,
  router
};
