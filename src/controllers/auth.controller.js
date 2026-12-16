const authService = require("../services/auth.service");
const tokenService = require("../services/token.service");
const { setAuthCookie, clearAuthCookie } = require("../middlewares/auth");

const showLogin = (req, res) => res.render("auth/login", { error: null });

const login = async (req, res) => {
  const { username, password } = req.body;
  const user = await authService.authenticate(username, password);

  if (!user) {
    return res.status(401).render("auth/login", { error: "Invalid username or password" });
  }
  setAuthCookie(res, tokenService.sign(user));
  res.redirect(303, "/");
};

const logout = (req, res) => {
  clearAuthCookie(res);
  res.redirect(303, "/login");
};

module.exports = { showLogin, login, logout };
