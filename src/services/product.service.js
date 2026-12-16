const { randomUUID } = require("crypto");
const transactionRepository = require("../repositories/transaction.repository");
const productRepository = require("../repositories/product.repository");
const activityService = require("./activity.service");
const AppError = require("../utils/AppError");

// Business rules live here; no req/res, no SQL.
// `actor` is the username performing the change; every write is recorded in the activity log.

const listByCategory = (category) => productRepository.findByCategory(category);

const getById = async (id) => {
  const product = await productRepository.findById(id);
  if (!product) throw new AppError("Product not found", 404);
  return product;
};

const create = async ({ id = randomUUID(), name, category, quantity }, actor) => {
  const product = { id, name, category, quantity };
  const matchesExisting = (existing) =>
    existing &&
    existing.name === name &&
    existing.category === category &&
    existing.quantity === quantity;

  const existing = await productRepository.findById(id);
  if (existing) {
    if (matchesExisting(existing)) return existing;
    throw new AppError("This product submission was already used", 409);
  }

  try {
    await transactionRepository.transaction(async (transaction) => {
      await productRepository.create(product, transaction);
      await activityService.record(
        actor,
        "created",
        { name, category },
        `qty ${quantity}`,
        transaction
      );
    });
  } catch (err) {
    if (err.name !== "SequelizeUniqueConstraintError") throw err;
    const duplicate = await productRepository.findById(id);
    if (matchesExisting(duplicate)) return duplicate;
    throw err;
  }
  return product;
};

const update = async (id, data, actor) => {
  const ok = await productRepository.update(id, data);
  if (!ok) throw new AppError("Product not found", 404);
  await activityService.record(actor, "updated", data);
};

/**
 * Saves many quantities in one go. `quantitiesById` is { [id]: number }.
 * Only products whose quantity actually changed are written (and logged);
 * ids that no longer exist are skipped. Returns the number of products changed.
 */
const setQuantities = async (quantitiesById, actor) => {
  const products = await productRepository.findByIds(Object.keys(quantitiesById));
  const changes = products
    .filter((p) => p.quantity !== quantitiesById[p.id])
    .map((p) => ({ product: p, previous: p.quantity, quantity: quantitiesById[p.id] }));
  if (changes.length === 0) return 0;

  await productRepository.updateQuantities(changes.map((c) => ({ id: c.product.id, quantity: c.quantity })));
  for (const c of changes) {
    await activityService.record(actor, "quantity", c.product, `${c.previous} → ${c.quantity}`);
  }
  return changes.length;
};

/** Returns the deleted product's category so the caller can redirect back. */
const remove = async (id, actor) => {
  const product = await getById(id);
  await productRepository.remove(id);
  await activityService.record(actor, "deleted", product);
  return product.category;
};

const getStockSummary = async () => {
  const { total, low } = await productRepository.getStockCounts();
  return { total, low, healthy: total - low };
};

module.exports = { listByCategory, getById, create, update, setQuantities, remove, getStockSummary };
