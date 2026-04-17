const path = require("path");
const sqlite3 = require("sqlite3");
const { drizzle } = require("drizzle-orm/sqlite-proxy");
const { sql } = require("drizzle-orm");

const databaseFile = path.resolve(__dirname, process.env.DATABASE_URL || "./resumerun.sqlite");
const sqlite = new sqlite3.Database(databaseFile);

function run(query, params = []) {
  const text = typeof query === "string" ? query : query.sql;
  return new Promise((resolve, reject) => {
    sqlite.all(text, params, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve({
        rows: rows.map((row) => Object.values(row))
      });
    });
  });
}

const db = drizzle(async (query, params, method) => {
  const text = typeof query === "string" ? query : query.sql;
  if (method === "run") {
    return new Promise((resolve, reject) => {
      sqlite.run(text, params, function onRun(err) {
        if (err) {
          reject(err);
          return;
        }
        resolve({ rows: [], lastInsertRowid: this.lastID, changes: this.changes });
      });
    });
  }

  return run(text, params);
});

async function initializeDb() {
  await new Promise((resolve, reject) => {
    sqlite.exec(
      `
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        pin_hash TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        push_subscription_json TEXT
      );
      CREATE TABLE IF NOT EXISTS resume_analysis (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        raw_text TEXT NOT NULL,
        analysis_json TEXT NOT NULL,
        uploaded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        task_name TEXT NOT NULL,
        description TEXT,
        category TEXT NOT NULL,
        points INTEGER NOT NULL,
        source TEXT NOT NULL,
        repeat_type TEXT NOT NULL DEFAULT 'once',
        due_date TEXT,
        is_active INTEGER NOT NULL DEFAULT 1,
        source_ref TEXT,
        metadata_json TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS task_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        task_id INTEGER NOT NULL,
        completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        completion_date TEXT NOT NULL,
        note TEXT,
        points_earned INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS resume_score (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        total_score INTEGER NOT NULL DEFAULT 0,
        dsa_score INTEGER NOT NULL DEFAULT 0,
        project_score INTEGER NOT NULL DEFAULT 0,
        ai_score INTEGER NOT NULL DEFAULT 0,
        company_score INTEGER NOT NULL DEFAULT 0,
        softskill_score INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS streaks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        current_streak INTEGER NOT NULL DEFAULT 0,
        longest_streak INTEGER NOT NULL DEFAULT 0,
        last_active_date TEXT,
        bonus_7_awarded INTEGER NOT NULL DEFAULT 0,
        bonus_30_awarded INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS companies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        role TEXT,
        email TEXT,
        phone TEXT,
        ctc TEXT,
        eligibility TEXT,
        visit_date TEXT,
        status TEXT NOT NULL DEFAULT 'not_started',
        targeting INTEGER NOT NULL DEFAULT 0,
        prep_type TEXT
      );
      CREATE TABLE IF NOT EXISTS ai_task_suggestions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        suggestion_json TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'suggested',
        week_key TEXT NOT NULL,
        generated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        refresh_date TEXT,
        replaced_from_id INTEGER
      );
      CREATE TABLE IF NOT EXISTS chat_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        date TEXT NOT NULL,
        messages_json TEXT NOT NULL DEFAULT '[]'
      );
      `,
      (err) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      }
    );
  });

  async function ensureColumn(table, column, definition) {
    return new Promise((resolve, reject) => {
      sqlite.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`, (error) => {
        if (!error || String(error.message || "").includes("duplicate column name")) {
          resolve();
          return;
        }
        reject(error);
      });
    });
  }

  await ensureColumn("companies", "email", "TEXT");
  await ensureColumn("companies", "phone", "TEXT");
}

module.exports = {
  db,
  initializeDb,
  sqlite
};
