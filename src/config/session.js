const session = require("express-session");
const env = require("./env");

// NOTE: the default MemoryStore is fine for a single process / development only.
// For multiple instances or production, swap `store` for a shared store
// (e.g. express-mysql-session or connect-redis).
module.exports = session({
  name: "ims.sid",
  secret: env.auth.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
    maxAge: 1000 * 60 * 60 * 8, // 8 hours
  },
});
