const TASK_CATEGORIES = ["dsa", "project", "ai", "company", "softskill", "other"];
const TASK_SOURCES = ["default", "ai", "manual", "resume_action"];
const TASK_DIFFICULTIES = ["easy", "medium", "hard"];
const TASK_REPEAT_TYPES = ["once", "daily", "weekly"];
const COMPANY_STATUSES = ["not_started", "prepping", "ready"];
const SCORE_LEVELS = [
  { name: "Beginner", min: 0, max: 200 },
  { name: "Developing", min: 201, max: 400 },
  { name: "Competitive", min: 401, max: 600 },
  { name: "Strong", min: 601, max: 800 },
  { name: "Placement Ready", min: 801, max: 1000 }
];
const RESUME_LEVELS = ["Beginner", "Developing", "Competitive", "Strong", "Placement Ready"];
const RESUME_SECTION_KEYS = ["dsa", "projects", "ai_knowledge", "internships", "communication"];
const AI_SUGGESTION_STATUSES = ["suggested", "accepted", "dismissed", "replaced"];
const PRIORITY_POINTS = {
  high: 30,
  medium: 20,
  low: 10
};
const DEFAULT_TASKS = [
  {
    taskName: "Solve 2 LeetCode problems",
    description: "Complete two interview-style problems and note the pattern you used.",
    category: "dsa",
    points: 30
  },
  {
    taskName: "Push a project commit or log progress",
    description: "Ship one meaningful update or write down your next implementation milestone.",
    category: "project",
    points: 20
  },
  {
    taskName: "Read one AI/tech article + summarise",
    description: "Read one current article and capture the key takeaway in a few lines.",
    category: "ai",
    points: 15
  },
  {
    taskName: "Research one on-campus company",
    description: "Review one target company's role, rounds, and likely preparation focus.",
    category: "company",
    points: 10
  },
  {
    taskName: "Review yesterday's mistakes",
    description: "Look back at yesterday's weak spots and write one specific correction.",
    category: "dsa",
    points: 10
  }
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getScoreLevel(score) {
  return SCORE_LEVELS.find((level) => score >= level.min && score <= level.max) || SCORE_LEVELS[0];
}

function normalizeTaskCategory(category) {
  const value = String(category || "").trim().toLowerCase();
  const mapping = {
    "ai/tech": "ai",
    "ai tech": "ai",
    project: "project",
    projects: "project",
    company: "company",
    "company research": "company",
    "soft skills": "softskill",
    softskill: "softskill",
    dsa: "dsa",
    other: "other",
    ai: "ai"
  };
  return mapping[value] || (TASK_CATEGORIES.includes(value) ? value : "other");
}

function validatePin(pin) {
  return /^\d{4}$/.test(String(pin || ""));
}

function validateTaskName(name) {
  const trimmed = String(name || "").trim();
  return trimmed.length >= 3 && trimmed.length <= 80;
}

function getTodayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function getWeekStart(date = new Date()) {
  const clone = new Date(date);
  const day = clone.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  clone.setDate(clone.getDate() + diff);
  clone.setHours(0, 0, 0, 0);
  return clone;
}

function isSameDay(dateA, dateB) {
  return new Date(dateA).toDateString() === new Date(dateB).toDateString();
}

module.exports = {
  AI_SUGGESTION_STATUSES,
  COMPANY_STATUSES,
  DEFAULT_TASKS,
  PRIORITY_POINTS,
  RESUME_LEVELS,
  RESUME_SECTION_KEYS,
  SCORE_LEVELS,
  TASK_CATEGORIES,
  TASK_DIFFICULTIES,
  TASK_REPEAT_TYPES,
  TASK_SOURCES,
  clamp,
  getScoreLevel,
  getTodayKey,
  getWeekStart,
  isSameDay,
  normalizeTaskCategory,
  validatePin,
  validateTaskName
};
