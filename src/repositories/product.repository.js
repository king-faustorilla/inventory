const { Op } = require("sequelize");
const { sequelize, Product } = require("../models");
const { LOW_STOCK_THRESHOLD } = require("../constants/product");

// Data-access only: all database queries live here and nowhere else.

const findByCategory = (category) =>
  Product.findAll({ where: { category }, order: [["name", "ASC"]], raw: true });

const findById = async (id) => (await Product.findByPk(id, { raw: true })) || null;

const create = async ({ id, name, category, quantity }, transaction) => {
  await Product.create({ id, name, category, quantity }, { transaction });
};

const update = async (id, { name, category, quantity }) => {
  const product = await Product.findByPk(id);
  if (!product) return false;
  await product.update({ name, category, quantity });
  return true;
};

const findByIds = (ids) => {
  if (ids.length === 0) return Promise.resolve([]);
  return Product.findAll({ where: { id: { [Op.in]: ids } }, raw: true });
};

/** Applies many quantity changes atomically: all succeed or none do. */
const updateQuantities = (changes) =>
  sequelize.transaction(async (transaction) => {
    for (const { id, quantity } of changes) {
      await Product.update({ quantity }, { where: { id }, transaction });
    }
  });

const remove = async (id) => (await Product.destroy({ where: { id } })) > 0;

const getStockCounts = async () => {
  const [total, low] = await Promise.all([
    Product.count(),
    Product.count({ where: { quantity: { [Op.lt]: LOW_STOCK_THRESHOLD } } }),
  ]);
  return { total, low };
};

module.exports = {
  findByCategory,
  findById,
  create,
  update,
  findByIds,
  updateQuantities,
  remove,
  getStockCounts,
};
