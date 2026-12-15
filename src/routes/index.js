const router = require("express").Router();
const { requireAuth } = require("../middlewares/auth");

router.use(require("./auth.routes")); // public

// Everything below requires a valid JWT.
router.use(requireAuth);
router.use("/", require("./dashboard.routes"));
router.use("/products", require("./product.routes"));
router.use("/admin", require("./admin.routes"));
router.use("/account", require("./account.routes"));

module.exports = router;
