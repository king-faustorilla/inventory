const router = require("express").Router();
const controller = require("../controllers/product.controller");
const { requireRole } = require("../middlewares/auth");

// Any logged-in user (admin or regular): view lists and update quantities.
router.get("/", controller.index);
router.patch("/quantities", controller.updateQuantities);

// Admin only: create, edit and delete products.
router.use(requireRole("admin"));
router.get("/new", controller.newForm);
router.post("/", controller.create);
router.get("/:id/edit", controller.editForm);
router.patch("/:id", controller.update);
router.delete("/:id", controller.destroy);

module.exports = router;
