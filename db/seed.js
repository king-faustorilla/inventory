/** Inserts a few sample products. Usage: npm run db:seed */
const { randomUUID } = require("crypto");
const { sequelize, Product } = require("../src/models");
const initDatabase = require("../src/config/initDatabase");

const samples = [
  ["A4 Paper Ream", "Paper", 120],
  ["Notebook 200 pages", "Paper", 8],
  ["Plastic Folder", "Plastic", 45],
  ["Storage Bin 20L", "Plastic", 6],
];

(async () => {
  await initDatabase();
  await Product.bulkCreate(
    samples.map(([name, category, quantity]) => ({ id: randomUUID(), name, category, quantity }))
  );
  console.log(`seeded ${samples.length} products`);
  await sequelize.close();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
