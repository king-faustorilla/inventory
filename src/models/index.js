const sequelize = require("../config/database");
const Product = require("./product.model");
const User = require("./user.model");
const ActivityLog = require("./activityLog.model");

module.exports = { sequelize, Product, User, ActivityLog };
