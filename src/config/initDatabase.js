const mysql = require("mysql2/promise");
const env = require("./env");
const { sequelize } = require("../models");
const { sslOptions } = require("./database");

/** Creates the MySQL database itself if it doesn't exist yet (needs CREATE privilege). */
const ensureDatabase = async () => {
  let conn;
  try {
    conn = await mysql.createConnection({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      ssl: sslOptions,
      connectTimeout: 8000,
    });
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS ${conn.escapeId(env.db.database)} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } catch (err) {
    // Hosted databases often forbid CREATE DATABASE; the database already exists there,
    // so carry on and let the real connection below report any genuine problem.
    console.warn(`Could not ensure database exists (${err.code || err.message}); continuing`);
  } finally {
    if (conn) await conn.end();
  }
};

/**
 * Called once at startup (and by the seed script). Creates the database and any
 * missing tables from the Sequelize models. Existing tables and data are left untouched.
 */
const initDatabase = async () => {
  await ensureDatabase();
  await sequelize.authenticate();
  await sequelize.sync();
};

module.exports = initDatabase;
