const express = require("express");
const { and, eq } = require("drizzle-orm");
const { streamChat } = require("../ai/chatHandler");
const { db } = require("../db/client");
const { chatSessions } = require("../db/schema");
const { requireAuth } = require("../middleware/auth");
const { getTodayKey } = require("../../shared/contracts");

const router = express.Router();

router.post("/", requireAuth, async (req, res, next) => {
  try {
    const incoming = Array.isArray(req.body.messages) ? req.body.messages : [];
    const recent = incoming.slice(-10);
    const todayKey = getTodayKey();
    const [existing] = await db
      .select()
      .from(chatSessions)
      .where(and(eq(chatSessions.userId, req.user.id), eq(chatSessions.date, todayKey)));

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Transfer-Encoding", "chunked");

    const reply = await streamChat(recent, res);
    res.end();

    const nextMessages = [...recent, { role: "assistant", content: reply }];
    if (existing) {
      await db.update(chatSessions).set({ messagesJson: JSON.stringify(nextMessages) }).where(eq(chatSessions.id, existing.id));
    } else {
      await db.insert(chatSessions).values({
        userId: req.user.id,
        date: todayKey,
        messagesJson: JSON.stringify(nextMessages)
      });
    }
  } catch (error) {
    next(error);
  }
});

module.exports = router;
