const { sqliteTable, text, integer } = require("drizzle-orm/sqlite-core");
const { sql } = require("drizzle-orm");

const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  pinHash: text("pin_hash").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  pushSubscriptionJson: text("push_subscription_json")
});

const resumeAnalysis = sqliteTable("resume_analysis", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  rawText: text("raw_text").notNull(),
  analysisJson: text("analysis_json").notNull(),
  uploadedAt: text("uploaded_at").notNull().default(sql`CURRENT_TIMESTAMP`)
});

const tasks = sqliteTable("tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  taskName: text("task_name").notNull(),
  description: text("description"),
  category: text("category").notNull(),
  points: integer("points").notNull(),
  source: text("source").notNull(),
  repeatType: text("repeat_type").notNull().default("once"),
  dueDate: text("due_date"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  sourceRef: text("source_ref"),
  metadataJson: text("metadata_json"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`)
});

const taskLogs = sqliteTable("task_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  taskId: integer("task_id").notNull().references(() => tasks.id),
  completedAt: text("completed_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  completionDate: text("completion_date").notNull(),
  note: text("note"),
  pointsEarned: integer("points_earned").notNull()
});

const resumeScore = sqliteTable("resume_score", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  totalScore: integer("total_score").notNull().default(0),
  dsaScore: integer("dsa_score").notNull().default(0),
  projectScore: integer("project_score").notNull().default(0),
  aiScore: integer("ai_score").notNull().default(0),
  companyScore: integer("company_score").notNull().default(0),
  softskillScore: integer("softskill_score").notNull().default(0),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)
});

const streaks = sqliteTable("streaks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  currentStreak: integer("current_streak").notNull().default(0),
  longestStreak: integer("longest_streak").notNull().default(0),
  lastActiveDate: text("last_active_date"),
  bonus7Awarded: integer("bonus_7_awarded", { mode: "boolean" }).notNull().default(false),
  bonus30Awarded: integer("bonus_30_awarded", { mode: "boolean" }).notNull().default(false)
});

const companies = sqliteTable("companies", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  role: text("role"),
  email: text("email"),
  phone: text("phone"),
  ctc: text("ctc"),
  eligibility: text("eligibility"),
  visitDate: text("visit_date"),
  status: text("status").notNull().default("not_started"),
  targeting: integer("targeting", { mode: "boolean" }).notNull().default(false),
  prepType: text("prep_type")
});

const aiTaskSuggestions = sqliteTable("ai_task_suggestions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  suggestionJson: text("suggestion_json").notNull(),
  status: text("status").notNull().default("suggested"),
  weekKey: text("week_key").notNull(),
  generatedAt: text("generated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  refreshDate: text("refresh_date"),
  replacedFromId: integer("replaced_from_id")
});

const chatSessions = sqliteTable("chat_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  date: text("date").notNull(),
  messagesJson: text("messages_json").notNull().default("[]")
});

module.exports = {
  aiTaskSuggestions,
  chatSessions,
  companies,
  resumeAnalysis,
  resumeScore,
  streaks,
  taskLogs,
  tasks,
  users
};
