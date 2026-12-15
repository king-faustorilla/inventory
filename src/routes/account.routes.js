const router = require("express").Router();
const controller = require("../controllers/account.controller");
const { requireRole } = require("../middlewares/auth");
const AppError = require("../utils/AppError");

// Database accounts only (users and admins). The built-in admin from .env has no
// database row, so its password stays in the environment config.
router.use(requireRole("user", "admin"));
router.use((req, res, next) => {
  if (!req.user.id) {
    return next(new AppError("The built-in admin password is managed in the .env file", 403));
  }
  next();
});
router.get("/password", controller.showPasswordForm);
router.post("/password", controller.changePassword);

module.exports = router;
