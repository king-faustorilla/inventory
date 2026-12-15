/**
 * Creates (or resets the password of) an admin account stored in the database.
 * Usage: npm run db:admin -- <username> <password>
 * Works the same locally and against Aiven; point .env at the database you want.
 */
const { randomUUID } = require("crypto");
const env = require("../src/config/env");
const { sequelize, User } = require("../src/models");
const initDatabase = require("../src/config/initDatabase");
const authService = require("../src/services/auth.service");

const [username, password] = process.argv.slice(2);

(async () => {
  if (!username || !password) throw new Error("Usage: npm run db:admin -- <username> <password>");
  if (!/^[A-Za-z0-9_.-]{3,50}$/.test(username)) throw new Error("Username must be 3–50 characters: letters, numbers, . _ -");
  if (password.length < 4 || Buffer.byteLength(password) > 72) throw new Error("Password must be 4–72 characters");
  if (username.toLowerCase() === env.auth.adminUsername.toLowerCase()) {
    throw new Error(`"${username}" is the built-in admin from .env; pick another username or change ADMIN_USERNAME / ADMIN_PASSWORD(_HASH)`);
  }

  await initDatabase();
  const password_hash = await authService.hashPassword(password);
  const existing = await User.findOne({ where: { username } });
  if (existing) {
    await existing.update({ password_hash, role: "admin" });
    console.log(`Updated "${username}": role admin, password reset`);
  } else {
    await User.create({ id: randomUUID(), username, password_hash, role: "admin", created_by: "db:admin" });
    console.log(`Created admin "${username}"`);
  }
  await sequelize.close();
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
