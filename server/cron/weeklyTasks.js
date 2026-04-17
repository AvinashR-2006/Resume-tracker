const { eq } = require("drizzle-orm");
const { db } = require("../db/client");
const { resumeAnalysis, users } = require("../db/schema");
const { generateAndStoreSuggestions } = require("../routes/tasks");
const { getTodayKey } = require("../../shared/contracts");

async function generateWeeklyTasksForAllUsers() {
  const people = await db.select().from(users);
  for (const user of people) {
    const analyses = await db.select().from(resumeAnalysis).where(eq(resumeAnalysis.userId, user.id));
    if (analyses.length > 0) {
      await generateAndStoreSuggestions(user.id, getTodayKey());
    }
  }
}

module.exports = {
  generateWeeklyTasksForAllUsers
};
