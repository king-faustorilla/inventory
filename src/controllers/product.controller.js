const productService = require("../services/product.service");
const AppError = require("../utils/AppError");
const {
  validateProduct,
  validateQuantities,
  isValidCategory,
} = require("../validators/product.validator");

const listUrl = (category) => `/products?category=${encodeURIComponent(category)}`;
const actor = (req) => req.user.username;

const index = async (req, res) => {
  const { category } = req.query;
  // The list is always category-scoped; anything else goes back to the dashboard.
  if (!isValidCategory(category)) return res.redirect("/");

  const products = await productService.listByCategory(category);
  res.render("products/index", { products, category });
};

const newForm = (req, res) => res.render("products/new", { error: null, form: {} });

const create = async (req, res) => {
  const { value, error } = validateProduct(req.body);
  if (error) {
    return res.status(400).render("products/new", { error, form: req.body });
  }
  await productService.create(value, actor(req));
  res.redirect(listUrl(value.category));
};

const editForm = async (req, res) => {
  const product = await productService.getById(req.params.id);
  res.render("products/edit", { product, error: null });
};

const update = async (req, res) => {
  const { value, error } = validateProduct(req.body);
  if (error) {
    const product = await productService.getById(req.params.id);
    return res.status(400).render("products/edit", { product, error });
  }
  await productService.update(req.params.id, value, actor(req));
  res.redirect(listUrl(value.category));
};

const updateQuantities = async (req, res) => {
  const { value, error } = validateQuantities(req.body.quantities);
  if (error) throw new AppError(error, 400);
  await productService.setQuantities(value, actor(req));

  const { category } = req.body;
  res.redirect(isValidCategory(category) ? listUrl(category) : "/");
};

const destroy = async (req, res) => {
  const category = await productService.remove(req.params.id, actor(req));
  res.redirect(listUrl(category));
};

module.exports = { index, newForm, create, editForm, update, updateQuantities, destroy };
