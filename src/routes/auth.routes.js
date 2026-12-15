const router = require("express").Router();
const controller = require("../controllers/auth.controller");
const { redirectIfAuthenticated } = require("../middlewares/auth");

router.get("/login", redirectIfAuthenticated, controller.showLogin);
router.post("/login", controller.login);
router.get("/logout", controller.logout);

module.exports = router;
