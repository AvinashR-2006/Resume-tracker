const { eq } = require("drizzle-orm");
const webPush = require("web-push");
const { db } = require("../db/client");
const { users } = require("../db/schema");
const { getTodayTasksForUser } = require("../utils/taskEngine");

async function sendDailyNotifications(label) {
  const people = await db.select().from(users);
  for (const user of people) {
    if (!user.pushSubscriptionJson) {
      continue;
    }
    const tasks = await getTodayTasksForUser(user.id);
    const pending = tasks.filter((task) => !task.completedToday).length;
    if (pending === 0) {
      continue;
    }

    let body = `Good morning ${user.name}! ${pending} tasks ready for today.`;
    if (label === "afternoon") {
      body = "Afternoon check-in — don't lose your streak!";
    }
    if (label === "night") {
      body = "Last chance! Complete at least 1 task today.";
    }
    if (label === "weekly") {
      body = "Your AI weekly plan is ready. Tap to check!";
    }

    await webPush.sendNotification(JSON.parse(user.pushSubscriptionJson), JSON.stringify({ title: "ResumeRun", body }));
  }
}

module.exports = {
  sendDailyNotifications
};
