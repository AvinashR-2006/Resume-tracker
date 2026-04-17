const jwt = require("jsonwebtoken");
const { db, sqlite } = require("../db/client");
const { resumeScore, streaks, tasks, users } = require("../db/schema");
const { eq } = require("drizzle-orm");
const crypto = require("crypto");
const { DEFAULT_TASKS } = require("../../shared/contracts");

function signToken(user) {
  return jwt.sign({ userId: user.id, name: user.name }, process.env.JWT_SECRET || "dev-secret", {
    expiresIn: "30d"
  });
}

function hashPin(pin) {
  return crypto.createHash("sha256").update(String(pin)).digest("hex");
}

async function getOrCreateLocalUser() {
  const [existing] = await db.select().from(users).limit(1);
  if (existing) return existing;

  await new Promise((resolve, reject) => {
    sqlite.run(
      "INSERT INTO users (name, pin_hash) VALUES (?, ?)",
      ["Guest", hashPin("0000")],
      (error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      }
    );
  });

  const [created] = await db.select().from(users).limit(1);
  return created || null;
}

async function ensureUserBootstrap(userId) {
  const [scoreRow] = await db.select().from(resumeScore).where(eq(resumeScore.userId, userId)).limit(1);
  if (!scoreRow) {
    await db.insert(resumeScore).values({
      userId,
      totalScore: 0,
      dsaScore: 0,
      projectScore: 0,
      aiScore: 0,
      companyScore: 0,
      softskillScore: 0
    });
  }

  const [streakRow] = await db.select().from(streaks).where(eq(streaks.userId, userId)).limit(1);
  if (!streakRow) {
    await db.insert(streaks).values({
      userId,
      currentStreak: 0,
      longestStreak: 0
    });
  }

  const userTasks = await db.select({ id: tasks.id }).from(tasks).where(eq(tasks.userId, userId)).limit(1);
  if (userTasks.length === 0) {
    await db.insert(tasks).values(
      DEFAULT_TASKS.map((task) => ({
        userId,
        taskName: task.taskName,
        description: task.description,
        category: task.category,
        points: task.points,
        source: "default",
        repeatType: "daily",
        isActive: true
      }))
    );
  }
}

async function requireAuth(req, res, next) {
  try {
    const fallbackUser = await getOrCreateLocalUser();
    if (!fallbackUser?.id) {
      const error = new Error("Unable to initialize local user.");
      error.status = 500;
      next(error);
      return;
    }

    await ensureUserBootstrap(fallbackUser.id);
    const auth = req.headers.authorization || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;

    if (!token) {
      req.user = fallbackUser;
      next();
      return;
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET || "dev-secret");
    const [user] = await db.select().from(users).where(eq(users.id, payload.userId));
    if (!user) {
      req.user = fallbackUser;
      next();
      return;
    }
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  requireAuth,
  signToken
};
