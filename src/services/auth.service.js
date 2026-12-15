const bcrypt = require("bcryptjs");
const env = require("../config/env");
const userRepository = require("../repositories/user.repository");

const ROUNDS = 12;

// The admin account comes from env (hashed once at boot if only a plain password was given).
const adminHash = env.auth.adminPasswordHash || bcrypt.hashSync(env.auth.adminPassword, ROUNDS);
// Compared against when the username is unknown, so timing doesn't reveal valid usernames.
const dummyHash = bcrypt.hashSync("not-a-real-password", ROUNDS);

const hashPassword = (password) => bcrypt.hash(password, ROUNDS);

/** Returns the authenticated user { id?, username, role } on success, or null. */
const authenticate = async (username, password) => {
  if (typeof username !== "string" || typeof password !== "string") return null;

  if (username === env.auth.adminUsername) {
    const ok = await bcrypt.compare(password, adminHash);
    return ok ? { username, role: "admin" } : null;
  }

  const user = await userRepository.findByUsername(username);
  const ok = await bcrypt.compare(password, user ? user.password_hash : dummyHash);
  return user && ok ? { id: user.id, username: user.username, role: user.role } : null;
};

module.exports = { authenticate, hashPassword };
