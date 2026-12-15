const jwt = require("jsonwebtoken");
const env = require("../config/env");

/** Signs a JWT for a user { id?, username, role }. The built-in .env admin has no id. */
const sign = (user) =>
  jwt.sign({ username: user.username, role: user.role }, env.jwt.secret, {
    algorithm: "HS256",
    expiresIn: env.jwt.ttlSeconds,
    subject: user.id || "env-admin",
  });

/** Returns the decoded payload, or null if the token is missing, expired or tampered with. */
const verify = (token) => {
  try {
    return jwt.verify(token, env.jwt.secret, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
};

module.exports = { sign, verify, ENV_ADMIN_SUBJECT: "env-admin" };
