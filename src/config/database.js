const { Sequelize } = require("sequelize");
const env = require("./env");

// One shared Sequelize instance (with its own connection pool) for the whole process.
const sequelize = new Sequelize(env.db.database, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: "mysql",
  logging: false,
  pool: { max: env.db.poolSize, min: 0, idle: 10000 },
});

module.exports = sequelize;
