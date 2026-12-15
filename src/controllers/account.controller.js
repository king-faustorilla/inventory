const userService = require("../services/user.service");
const AppError = require("../utils/AppError");
const { validatePasswordChange } = require("../validators/user.validator");

const showPasswordForm = (req, res) =>
  res.render("account/password", { error: null, success: null });

const changePassword = async (req, res) => {
  const { value, error } = validatePasswordChange(req.body);
  if (error) return res.status(400).render("account/password", { error, success: null });

  try {
    await userService.changePassword(req.user.id, value.currentPassword, value.newPassword);
  } catch (err) {
    if (err instanceof AppError && err.statusCode === 400) {
      return res.status(400).render("account/password", { error: err.message, success: null });
    }
    throw err;
  }
  res.render("account/password", { error: null, success: "Password updated" });
};

module.exports = { showPasswordForm, changePassword };
