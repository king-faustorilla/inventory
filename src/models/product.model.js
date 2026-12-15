const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const { CATEGORIES } = require("../constants/product");

// Attribute names match the column names (snake_case) so query results keep the
// same shape the views already use.
const Product = sequelize.define(
  "Product",
  {
    id: { type: DataTypes.STRING(36), primaryKey: true },
    name: { type: DataTypes.STRING(255), allowNull: false },
    category: { type: DataTypes.ENUM(...CATEGORIES), allowNull: false },
    quantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  },
  {
    tableName: "products",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    indexes: [{ name: "idx_products_category_name", fields: ["category", "name"] }],
  }
);

module.exports = Product;
