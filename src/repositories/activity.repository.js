const { ActivityLog } = require("../models");

const record = async (
  { username, action, productName, category = null, detail = null },
  transaction
) => {
  await ActivityLog.create(
    { username, action, product_name: productName, category, detail },
    { transaction }
  );
};

const findRecent = (limit) =>
  ActivityLog.findAll({
    attributes: ["username", "action", "product_name", "category", "detail", "created_at"],
    order: [["id", "DESC"]],
    limit,
    raw: true,
  });

/** Most recent change for one category, or null if it has never been changed. */
const findLatestByCategory = async (category) =>
  (await ActivityLog.findOne({
    attributes: ["username", "action", "product_name", "category", "detail", "created_at"],
    where: { category },
    order: [["id", "DESC"]],
    raw: true,
  })) || null;

module.exports = { record, findRecent, findLatestByCategory };
