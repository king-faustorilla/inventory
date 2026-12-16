// Test env must be set before any app module reads process.env.
process.env.MYSQLUSER = "test";
process.env.MYSQLDATABASE = "test";
process.env.JWT_SECRET = "test-jwt-secret";
process.env.ADMIN_USERNAME = "admin";
process.env.ADMIN_PASSWORD = "secret123";
process.env.NODE_ENV = "test";

const productRepository = require("../src/repositories/product.repository");
const userRepository = require("../src/repositories/user.repository");
const activityRepository = require("../src/repositories/activity.repository");
const transactionRepository = require("../src/repositories/transaction.repository");

/** In-memory replacements for the MySQL-backed repositories. */
const installFakeRepositories = () => {
  const products = new Map();
  const users = new Map();
  const activity = [];

  Object.assign(productRepository, {
    findByCategory: async (category) => [...products.values()].filter((p) => p.category === category),
    findById: async (id) => (products.has(id) ? { ...products.get(id) } : null),
    create: async (p) => {
      if (products.has(p.id)) {
        const error = new Error("Duplicate product id");
        error.name = "SequelizeUniqueConstraintError";
        throw error;
      }
      products.set(p.id, { ...p });
    },
    update: async (id, d) => (products.has(id) ? (products.set(id, { ...products.get(id), ...d }), true) : false),
    findByIds: async (ids) => ids.filter((id) => products.has(id)).map((id) => ({ ...products.get(id) })),
    updateQuantities: async (changes) => changes.forEach(({ id, quantity }) => (products.get(id).quantity = quantity)),
    remove: async (id) => products.delete(id),
    getStockCounts: async () => ({ total: products.size, low: 0 }),
  });

  Object.assign(userRepository, {
    findByUsername: async (name) => [...users.values()].find((u) => u.username === name) || null,
    findById: async (id) => users.get(id) || null,
    findAll: async () => [...users.values()],
    create: async ({ id, username, passwordHash, role = "user", createdBy }) =>
      void users.set(id, { id, username, password_hash: passwordHash, role, created_by: createdBy, created_at: new Date() }),
    remove: async (id) => users.delete(id),
    updatePassword: async (id, hash) => void (users.get(id).password_hash = hash),
  });

  Object.assign(activityRepository, {
    record: async (r) =>
      void activity.push({ username: r.username, action: r.action, product_name: r.productName, category: r.category, detail: r.detail, created_at: new Date() }),
    findRecent: async (limit) => [...activity].reverse().slice(0, limit),
    findLatestByCategory: async (category) => [...activity].reverse().find((a) => a.category === category) || null,
  });

  transactionRepository.transaction = async (callback) => callback(null);

  return { products, users, activity };
};

module.exports = { installFakeRepositories };
