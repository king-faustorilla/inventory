const env = require("../config/env");
const tokenService = require("../services/token.service");
const userRepository = require("../repositories/user.repository");
const AppError = require("../utils/AppError");

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax",
  secure: env.isProduction,
  path: "/",
});

const setAuthCookie = (res, token) => {
  res.cookie(env.jwt.cookieName, token, { ...cookieOptions(), maxAge: env.jwt.ttlSeconds * 1000 });
  res.clearCookie("ims.token", cookieOptions());
};

const clearAuthCookie = (res) => {
  res.clearCookie(env.jwt.cookieName, cookieOptions());
  res.clearCookie("ims.token", cookieOptions());
};

/** Token from the auth cookie (browser) or an `Authorization: Bearer` header (API clients). */
const extractToken = (req) => {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) return header.slice(7);
  return req.cookies ? req.cookies[env.jwt.cookieName] : undefined;
};

/**
 * Runs on every request. Sets req.user = { id?, username, role } from a valid JWT, else null.
 * Accounts stored in the database are re-checked on each request, so deleting a user (or
 * changing their role) takes effect immediately instead of waiting for the token to expire.
 */
const authenticate = async (req, res, next) => {
  req.user = null;
  const token = extractToken(req);
  if (!token) return next();

  const payload = tokenService.verify(token);
  if (!payload) {
    clearAuthCookie(res);
    return next();
  }

  if (payload.sub === tokenService.ENV_ADMIN_SUBJECT) {
    req.user = { username: payload.username, role: "admin" };
    return next();
  }

  const account = await userRepository.findById(payload.sub);
  if (!account) {
    clearAuthCookie(res);
    return next();
  }
  req.user = { id: account.id, username: account.username, role: account.role };
  next();
};

const requireAuth = (req, res, next) => {
  if (!req.user) return res.redirect(303, "/login");
  next();
};

const redirectIfAuthenticated = (req, res, next) => {
  if (req.user) return res.redirect("/");
  next();
};

/** Allow only the given roles (after requireAuth). */
const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new AppError("You don't have permission to do that", 403));
  }
  next();
};

module.exports = {
  authenticate,
  requireAuth,
  redirectIfAuthenticated,
  requireRole,
  setAuthCookie,
  clearAuthCookie,
};
