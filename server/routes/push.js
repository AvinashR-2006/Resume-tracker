const express = require("express");
const { eq } = require("drizzle-orm");
const webPush = require("web-push");
const { db } = require("../db/client");
const { users } = require("../db/schema");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webPush.setVapidDetails(
    "mailto:hello@resumerun.app",
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

router.post("/subscribe", requireAuth, async (req, res) => {
  await db
    .update(users)
    .set({ pushSubscriptionJson: JSON.stringify(req.body.subscription) })
    .where(eq(users.id, req.user.id));
  res.json({ ok: true });
});

router.post("/send", async (req, res) => {
  const { userId, title, body } = req.body;
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user?.pushSubscriptionJson) {
    res.json({ ok: true, skipped: true });
    return;
  }

  await webPush.sendNotification(
    JSON.parse(user.pushSubscriptionJson),
    JSON.stringify({ title, body })
  );

  res.json({ ok: true });
});

module.exports = router;
