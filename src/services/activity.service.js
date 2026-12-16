const activityRepository = require("../repositories/activity.repository");
const { CATEGORIES } = require("../constants/product");

const RECENT_LIMIT = 5;

/** `product` is { name, category } — the category is stored so the log survives product deletes. */
const record = (username, action, product, detail, transaction) =>
  activityRepository.record({
    username,
    action,
    productName: product.name,
    category: product.category,
    detail,
  }, transaction);

/** Newest-first list of inventory changes shaped for display (empty if none yet). */
const getRecentUpdates = async (limit = RECENT_LIMIT) => {
  const rows = await activityRepository.findRecent(limit);
  return rows.map((row) => ({
    username: row.username,
    category: row.category,
    at: new Date(row.created_at),
  }));
};

/** { Paper: { username, at } | null, Plastic: ... } — when each category was last changed, and by whom. */
const getLastUpdateByCategory = async () => {
  const rows = await Promise.all(CATEGORIES.map((c) => activityRepository.findLatestByCategory(c)));
  return Object.fromEntries(
    CATEGORIES.map((category, i) => [
      category,
      rows[i] ? { username: rows[i].username, at: new Date(rows[i].created_at) } : null,
    ])
  );
};

module.exports = { record, getRecentUpdates, getLastUpdateByCategory };
