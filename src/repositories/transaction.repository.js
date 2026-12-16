const { sequelize } = require("../models");

const transaction = (callback) => sequelize.transaction(callback);

module.exports = { transaction };
