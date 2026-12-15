const { Sequelize } = require("sequelize");
const mysql2 = require("mysql2");
const env = require("./env");

// TLS options shared by Sequelize and the one-off "create database" connection.
const sslOptions = env.db.ssl
  ? env.db.sslCa
    ? { ca: env.db.sslCa, rejectUnauthorized: true }
    : { rejectUnauthorized: false }
  : undefined;

// One shared Sequelize instance (with its own connection pool) for the whole process.
const sequelize = new Sequelize(env.db.database, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: "mysql",
  dialectModule: mysql2, // explicit so serverless bundlers include the driver
  dialectOptions: { connectTimeout: 8000, ...(sslOptions ? { ssl: sslOptions } : {}) },
  logging: false,
  pool: { max: env.db.poolSize, min: 0, idle: 10000 },
});

module.exports = sequelize;
module.exports.sslOptions = sslOptions;
