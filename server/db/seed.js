const crypto = require("crypto");
const { db } = require("./client");
const { tasks, resumeScore, streaks, users } = require("./schema");
const { DEFAULT_TASKS } = require("../../shared/contracts");

function hashPin(pin) {
  return crypto.createHash("sha256").update(String(pin)).digest("hex");
}

async function seedUserDefaults(userId) {
  if (!userId) {
    throw new Error("Cannot seed defaults without a valid user ID.");
  }

  await db.insert(resumeScore).values({
    userId,
    totalScore: 0,
    dsaScore: 0,
    projectScore: 0,
    aiScore: 0,
    companyScore: 0,
    softskillScore: 0
  });

  await db.insert(streaks).values({
    userId,
    currentStreak: 0,
    longestStreak: 0
  });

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

module.exports = {
  hashPin,
  seedUserDefaults
};
