/**
 * Minimal migration runner: applies db/migrations/*.sql in filename order
 * and records them in a `schema_migrations` table so each runs once.
 * Usage: npm run db:migrate
 */
const fs = require("fs");
const path = require("path");
const pool = require("../src/config/database");

(async () => {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       name VARCHAR(255) PRIMARY KEY,
       applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
     )`
  );
  const [rows] = await pool.query("SELECT name FROM schema_migrations");
  const done = new Set(rows.map((r) => r.name));
  const dir = path.join(__dirname, "migrations");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

  for (const file of files) {
    if (done.has(file)) continue;
    await pool.query(fs.readFileSync(path.join(dir, file), "utf8"));
    await pool.query("INSERT INTO schema_migrations (name) VALUES (?)", [file]);
    console.log(`applied ${file}`);
  }
  console.log("migrations up to date");
  await pool.end();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
