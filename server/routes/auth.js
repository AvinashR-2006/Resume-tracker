const crypto = require("crypto");
const express = require("express");
const { eq, sql } = require("drizzle-orm");
const { db } = require("../db/client");
const {
  aiTaskSuggestions,
  chatSessions,
  companies,
  resumeAnalysis,
  resumeScore,
  streaks,
  taskLogs,
  tasks,
  users
} = require("../db/schema");
const { seedUserDefaults } = require("../db/seed");
const { signToken } = require("../middleware/auth");
const { validatePin } = require("../../shared/contracts");

const router = express.Router();

function hashPin(pin) {
  return crypto.createHash("sha256").update(String(pin)).digest("hex");
}

router.post("/setup", async (req, res) => {
  const { name, pin } = req.body;
  if (!name || !validatePin(pin)) {
    res.status(400).json({ error: "Provide a name and a valid 4-digit PIN." });
    return;
  }

  const existing = await db.select().from(users).limit(1);
  if (existing.length > 0) {
    res.status(409).json({ error: "Setup has already been completed." });
    return;
  }

  const inserted = await db.insert(users).values({
    name: String(name).trim(),
    pinHash: hashPin(pin)
  });
  const insertedUserId = Number(inserted?.lastInsertRowid || 0);
  const [user] = insertedUserId
    ? await db.select().from(users).where(eq(users.id, insertedUserId)).limit(1)
    : await db.select().from(users).orderBy(sql`${users.id} desc`).limit(1);

  if (!user?.id) {
    res.status(500).json({ error: "Failed to create user." });
    return;
  }

  await seedUserDefaults(user.id);

  res.json({
    token: signToken(user),
    user: { id: user.id, name: user.name }
  });
});

router.get("/status", async (_req, res) => {
  const existing = await db.select().from(users).limit(1);
  res.json({ isSetupComplete: existing.length > 0 });
});

router.post("/login", async (req, res) => {
  const { pin } = req.body;
  if (!validatePin(pin)) {
    res.status(400).json({ error: "Enter a valid 4-digit PIN." });
    return;
  }

  const [user] = await db.select().from(users).limit(1);
  if (!user) {
    res.status(404).json({ error: "No account found. Please complete first launch setup." });
    return;
  }

  const savedPinHash = user?.pinHash || user?.pin_hash;
  const normalizedSavedPin = String(savedPinHash || "").trim();
  const hashedInputPin = hashPin(pin);
  const isHashedPin = /^[a-f0-9]{64}$/i.test(normalizedSavedPin);
  const isValidLogin =
    (isHashedPin && normalizedSavedPin === hashedInputPin) ||
    (!isHashedPin && normalizedSavedPin === String(pin));

  if (!isValidLogin) {
    res.status(401).json({ error: "Incorrect PIN." });
    return;
  }

  if (!isHashedPin) {
    await db.update(users).set({ pinHash: hashedInputPin }).where(eq(users.id, user.id));
  }

  res.json({
    token: signToken(user),
    user: { id: user.id, name: user.name }
  });
});

router.post("/reset", async (_req, res) => {
  await db.delete(taskLogs);
  await db.delete(tasks);
  await db.delete(aiTaskSuggestions);
  await db.delete(resumeAnalysis);
  await db.delete(resumeScore);
  await db.delete(streaks);
  await db.delete(companies);
  await db.delete(chatSessions);
  await db.delete(users);

  res.json({ ok: true, message: "All local app data was reset." });
});

module.exports = router;
