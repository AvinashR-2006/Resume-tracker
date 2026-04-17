require("dotenv").config();

module.exports = {
  schema: "./db/schema.js",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    url: process.env.DATABASE_URL || "./resumerun.sqlite"
  }
};
