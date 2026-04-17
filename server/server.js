const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });
require("dotenv").config();

const cron = require("node-cron");
const cors = require("cors");
const express = require("express");
const { eq } = require("drizzle-orm");
const authRoutes = require("./routes/auth");
const chatRoutes = require("./routes/chat");
const companiesRoutes = require("./routes/companies");
const pushRoutes = require("./routes/push");
const resumeRoutes = require("./routes/resume");
const scoreRoutes = require("./routes/score");
const { router: tasksRoutes, generateAndStoreSuggestions } = require("./routes/tasks");
const { getMotivationNudge } = require("./ai/motivationNudge");
const { generateWeeklyTasksForAllUsers } = require("./cron/weeklyTasks");
const { sendDailyNotifications } = require("./cron/dailyNotifs");
const { db, initializeDb } = require("./db/client");
const { resumeAnalysis, streaks, users } = require("./db/schema");
const { requireAuth } = require("./middleware/auth");
const { getTodayKey } = require("../shared/contracts");

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: false
  })
);
app.use(express.json({ limit: "10mb" }));

app.get("/api/health", (_, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRoutes);
app.use("/api/resume", resumeRoutes);
app.use("/api/tasks", tasksRoutes);
app.use("/api/score", scoreRoutes);
app.get("/api/streak", requireAuth, async (req, res) => {
  const [streak] = await db.select().from(streaks).where(eq(streaks.userId, req.user.id));
  res.json({ streak });
});
app.use("/api/companies", companiesRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/push", pushRoutes);

app.get("/api/motivation", requireAuth, async (req, res, next) => {
  try {
    const rows = await db.select().from(resumeAnalysis).where(eq(resumeAnalysis.userId, req.user.id));
    const analysis = rows[0] ? JSON.parse(rows[0].analysisJson) : null;
    const weakArea =
      analysis &&
      Object.entries(analysis.sections || {}).sort((a, b) => (a[1]?.score || 0) - (b[1]?.score || 0))[0]?.[0];
    const message = await getMotivationNudge(weakArea || "dsa");
    res.json({ message });
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  const status = error.status || 500;
  res.status(status).json({ error: error.message || "Something went wrong." });
});

async function maybeGenerateFirstLoginPlan() {
  if (!process.env.GROQ_API_KEY) {
    return;
  }
  const people = await db.select().from(users);
  for (const user of people) {
    const analyses = await db.select().from(resumeAnalysis).where(eq(resumeAnalysis.userId, user.id));
    if (analyses.length > 0) {
      await generateAndStoreSuggestions(user.id, getTodayKey());
    }
  }
}

async function start() {
  await initializeDb();
  await maybeGenerateFirstLoginPlan();

  cron.schedule("0 6 * * 0", async () => {
    await generateWeeklyTasksForAllUsers();
    await sendDailyNotifications("weekly");
  });
  cron.schedule("0 9 * * *", async () => sendDailyNotifications("morning"));
  cron.schedule("0 15 * * *", async () => sendDailyNotifications("afternoon"));
  cron.schedule("0 21 * * *", async () => sendDailyNotifications("night"));

  app.listen(port, () => {
    console.log(`ResumeRun API listening on ${port}`);
  });
}

start();
