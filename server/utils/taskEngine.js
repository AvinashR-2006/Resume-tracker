const { and, eq, gte, inArray, lte, ne, sql } = require("drizzle-orm");
const { db } = require("../db/client");
const { aiTaskSuggestions, resumeAnalysis, resumeScore, streaks, taskLogs, tasks } = require("../db/schema");
const { clamp, getTodayKey, getWeekStart, normalizeTaskCategory } = require("../../shared/contracts");

function shouldAppearToday(task, today = new Date()) {
  if (!task.isActive) {
    return false;
  }

  const dueDate = task.dueDate ? new Date(task.dueDate) : null;
  const day = today.getDay();

  if (task.repeatType === "daily") {
    return !dueDate || dueDate <= today;
  }

  if (task.repeatType === "weekly") {
    return day === 1 && (!dueDate || dueDate <= today);
  }

  if (task.source === "ai") {
    return true;
  }

  if (!dueDate) {
    return true;
  }

  return dueDate.toDateString() === today.toDateString();
}

function hydrateTask(task) {
  return {
    ...task,
    metadata: task.metadataJson ? JSON.parse(task.metadataJson) : null
  };
}

async function getTodayTasksForUser(userId) {
  const taskRows = await db.select().from(tasks).where(and(eq(tasks.userId, userId), eq(tasks.isActive, true)));
  const today = new Date();
  const todayKey = getTodayKey(today);
  const logs = await db.select().from(taskLogs).where(and(eq(taskLogs.userId, userId), eq(taskLogs.completionDate, todayKey)));
  const completedIds = new Set(logs.map((log) => log.taskId));

  const sourcePriority = {
    manual: 0,
    ai: 1,
    resume_action: 2,
    default: 3
  };

  return taskRows
    .map(hydrateTask)
    .filter((task) => shouldAppearToday(task, today))
    .sort((a, b) => {
      const sourceRank = (sourcePriority[a.source] ?? 4) - (sourcePriority[b.source] ?? 4);
      if (sourceRank !== 0) return sourceRank;
      return (b.id || 0) - (a.id || 0);
    })
    .map((task) => ({
      ...task,
      completedToday: completedIds.has(task.id)
    }));
}

function scoreFieldForCategory(category) {
  switch (normalizeTaskCategory(category)) {
    case "dsa":
      return "dsaScore";
    case "project":
      return "projectScore";
    case "ai":
      return "aiScore";
    case "company":
      return "companyScore";
    default:
      return "softskillScore";
  }
}

async function updateScoreForCompletion(userId, task) {
  const [scoreRow] = await db.select().from(resumeScore).where(eq(resumeScore.userId, userId));
  if (!scoreRow) {
    return null;
  }

  const field = scoreFieldForCategory(task.category);
  const next = {
    totalScore: clamp(scoreRow.totalScore + task.points, 0, 1000),
    dsaScore: scoreRow.dsaScore,
    projectScore: scoreRow.projectScore,
    aiScore: scoreRow.aiScore,
    companyScore: scoreRow.companyScore,
    softskillScore: scoreRow.softskillScore,
    updatedAt: new Date().toISOString()
  };
  next[field] = clamp(scoreRow[field] + task.points, 0, 1000);

  await db
    .update(resumeScore)
    .set(next)
    .where(eq(resumeScore.id, scoreRow.id));

  return next;
}

async function recalculateStreak(userId) {
  const [streakRow] = await db.select().from(streaks).where(eq(streaks.userId, userId));
  if (!streakRow) {
    return null;
  }

  const todayTasks = await getTodayTasksForUser(userId);
  const completedToday = todayTasks.filter((task) => task.completedToday).length;
  const required = Math.ceil(Math.max(todayTasks.length, 1) * 0.5);
  const todayKey = getTodayKey();

  if (completedToday < required) {
    return streakRow;
  }

  let nextStreak = streakRow.currentStreak;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getTodayKey(yesterday);

  if (streakRow.lastActiveDate === todayKey) {
    nextStreak = streakRow.currentStreak;
  } else if (streakRow.lastActiveDate === yesterdayKey) {
    nextStreak += 1;
  } else {
    nextStreak = 1;
  }

  const updates = {
    currentStreak: nextStreak,
    longestStreak: Math.max(streakRow.longestStreak, nextStreak),
    lastActiveDate: todayKey
  };

  let bonus = 0;
  if (nextStreak >= 7 && !streakRow.bonus7Awarded) {
    updates.bonus7Awarded = true;
    bonus += 50;
  }
  if (nextStreak >= 30 && !streakRow.bonus30Awarded) {
    updates.bonus30Awarded = true;
    bonus += 200;
  }

  await db.update(streaks).set(updates).where(eq(streaks.id, streakRow.id));

  if (bonus > 0) {
    const [scoreRow] = await db.select().from(resumeScore).where(eq(resumeScore.userId, userId));
    await db
      .update(resumeScore)
      .set({
        totalScore: clamp(scoreRow.totalScore + bonus, 0, 1000),
        updatedAt: new Date().toISOString()
      })
      .where(eq(resumeScore.id, scoreRow.id));
  }

  return { ...streakRow, ...updates };
}

async function seedResumeBaseScore(userId, analysis) {
  const [scoreRow] = await db.select().from(resumeScore).where(eq(resumeScore.userId, userId));
  if (!scoreRow) {
    return;
  }

  await db
    .update(resumeScore)
    .set({
      totalScore: Math.max(scoreRow.totalScore, analysis.overall_score || 0),
      dsaScore: Math.max(scoreRow.dsaScore, analysis.sections?.dsa?.score || 0),
      projectScore: Math.max(scoreRow.projectScore, analysis.sections?.projects?.score || 0),
      aiScore: Math.max(scoreRow.aiScore, analysis.sections?.ai_knowledge?.score || 0),
      companyScore: Math.max(scoreRow.companyScore, analysis.sections?.internships?.score || 0),
      softskillScore: Math.max(scoreRow.softskillScore, analysis.sections?.communication?.score || 0),
      updatedAt: new Date().toISOString()
    })
    .where(eq(resumeScore.id, scoreRow.id));
}

async function getWeakCategories(userId) {
  const [analysisRow] = await db
    .select()
    .from(resumeAnalysis)
    .where(eq(resumeAnalysis.userId, userId))
    .orderBy(sql`${resumeAnalysis.uploadedAt} desc`)
    .limit(1);

  if (!analysisRow) {
    return ["dsa", "projects"];
  }

  const analysis = JSON.parse(analysisRow.analysisJson);
  return Object.entries(analysis.sections || {})
    .sort((a, b) => (a[1]?.score || 0) - (b[1]?.score || 0))
    .slice(0, 2)
    .map(([key]) => key);
}

async function replaceSuggestion(userId, suggestionId, replacement) {
  const weekKey = getTodayKey(getWeekStart());
  await db
    .update(aiTaskSuggestions)
    .set({ status: "dismissed" })
    .where(and(eq(aiTaskSuggestions.userId, userId), eq(aiTaskSuggestions.id, suggestionId)));

  const inserted = await db.insert(aiTaskSuggestions).values({
    userId,
    suggestionJson: JSON.stringify(replacement),
    status: "suggested",
    weekKey,
    refreshDate: getTodayKey(),
    replacedFromId: suggestionId
  });

  return inserted;
}

module.exports = {
  getTodayTasksForUser,
  getWeakCategories,
  recalculateStreak,
  replaceSuggestion,
  seedResumeBaseScore,
  shouldAppearToday,
  updateScoreForCompletion
};
