/**
 * Sanity check for the database and the admin login. Usage:
 *   npm run db:check                       # connection, tables, columns, admin settings
 *   npm run db:check -- --login King king123   # also try a real login
 */
const env = require("../src/config/env");
const { sequelize, Product, User, ActivityLog } = require("../src/models");
const initDatabase = require("../src/config/initDatabase");

const BCRYPT = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;
const ok = (m) => console.log(`  OK    ${m}`);
const bad = (m) => { console.log(`  FAIL  ${m}`); process.exitCode = 1; };

(async () => {
  console.log(`\nDatabase  ${env.db.user}@${env.db.host}:${env.db.port}/${env.db.database}  (TLS ${env.db.ssl ? "on" : "off"}, CA ${env.db.sslCa ? "verified" : "not verified"})`);
  await initDatabase();
  const [[v]] = await sequelize.query("SELECT VERSION() AS version");
  ok(`connected, MySQL ${v.version}`);

  const qi = sequelize.getQueryInterface();
  const tables = (await qi.showAllTables()).map((t) => (typeof t === "string" ? t : t.tableName));
  console.log(`\nTables in this database: ${tables.join(", ")}`);
  for (const Model of [Product, User, ActivityLog]) {
    const table = Model.getTableName();
    const actual = Object.keys(await qi.describeTable(table));
    const missing = Object.keys(Model.getAttributes()).filter((c) => !actual.includes(c));
    missing.length
      ? bad(`table "${table}" is missing columns: ${missing.join(", ")} (it probably belongs to another project; use a fresh database)`)
      : ok(`table "${table}" has the columns this app needs`);
  }
  const others = tables.filter((t) => !["products", "users", "activity_log"].includes(t));
  if (others.length) console.log(`  NOTE  ${others.length} other table(s) here are not part of this app (${others.slice(0, 5).join(", ")}${others.length > 5 ? ", …" : ""})`);

  console.log(`\nBuilt-in admin  username "${env.auth.adminUsername}"`);
  if (env.auth.adminPasswordHash) {
    BCRYPT.test(env.auth.adminPasswordHash)
      ? ok("ADMIN_PASSWORD_HASH is a valid bcrypt hash")
      : bad(`ADMIN_PASSWORD_HASH is NOT a valid bcrypt hash (length ${env.auth.adminPasswordHash.length}; should be 60 and start with $2b$)`);
    if (env.auth.adminPassword) console.log("  NOTE  ADMIN_PASSWORD is ignored because ADMIN_PASSWORD_HASH is set");
  } else {
    ok("password comes from ADMIN_PASSWORD (plain; fine locally, use a hash in production)");
  }

  const admins = await User.findAll({ where: { role: "admin" }, attributes: ["username"], raw: true });
  console.log(`Admins stored in the database: ${admins.length ? admins.map((a) => a.username).join(", ") : "none"}`);

  const i = process.argv.indexOf("--login");
  if (i > -1) {
    const [username, password] = process.argv.slice(i + 1);
    const user = await require("../src/services/auth.service").authenticate(username, password);
    user ? ok(`login works for "${username}" (role: ${user.role})`) : bad(`login FAILED for "${username}"`);
  }
  console.log("");
  await sequelize.close();
})().catch((err) => {
  console.error("\n  FAIL ", err.code || "", err.message, "\n");
  process.exit(1);
});
