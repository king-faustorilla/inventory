const router = require("express").Router();
const controller = require("../controllers/admin.controller");
const { requireRole } = require("../middlewares/auth");

router.use(requireRole("admin"));
router.get("/users", controller.listUsers);
router.post("/users", controller.createUser);
router.delete("/users/:id", controller.deleteUser);

module.exports = router;
