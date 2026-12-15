const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const ActivityLog = sequelize.define(
  "ActivityLog",
  {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    username: { type: DataTypes.STRING(50), allowNull: false },
    action: { type: DataTypes.STRING(30), allowNull: false },
    product_name: { type: DataTypes.STRING(255), allowNull: false },
    category: { type: DataTypes.STRING(20), allowNull: true },
    detail: { type: DataTypes.STRING(255), allowNull: true },
  },
  {
    tableName: "activity_log",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
    indexes: [{ name: "idx_activity_created_at", fields: ["created_at"] }],
  }
);

module.exports = ActivityLog;
