// require("dotenv").config();

// const required = (name) => {
//   const value = process.env[name];
//   if (!value) throw new Error(`Missing required environment variable: ${name}`);
//   return value;
// };

// const nodeEnv = process.env.NODE_ENV || "development";

// const env = {
//   nodeEnv,
//   isProduction: nodeEnv === "production",
//   port: Number(process.env.PORT) || 8080,
//   db: {
//     host: process.env.MYSQLHOST || "localhost",
//     port: Number(process.env.MYSQLPORT) || 3306,
//     user: required("MYSQLUSER"),
//     password: process.env.MYSQLPASSWORD || "",
//     database: required("MYSQLDATABASE"),
//     poolSize: Number(process.env.DB_POOL_SIZE) || 10,
//     // Managed databases (Aiven) require TLS. Set DB_SSL=true and paste the CA certificate into DB_SSL_CA.
//     ssl: process.env.DB_SSL === "true",
//     sslCa: (process.env.DB_SSL_CA || "").replace(/\\n/g, "\n"),
//   },
//   auth: {
//     adminUsername: required("ADMIN_USERNAME"),
//     adminPasswordHash: process.env.ADMIN_PASSWORD_HASH || "",
//     adminPassword: process.env.ADMIN_PASSWORD || "",
//   },
// };

// env.jwt = {
//   secret: required("JWT_SECRET"),
//   ttlSeconds: (Number(process.env.JWT_EXPIRES_HOURS) || 8) * 60 * 60,
//   cookieName: "ims.token",
// };

// if (!env.auth.adminPasswordHash && !env.auth.adminPassword) {
//   throw new Error("Set ADMIN_PASSWORD_HASH (preferred) or ADMIN_PASSWORD");
// }

// module.exports = env;

require("dotenv").config();

const required = (name) => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

const nodeEnv = process.env.NODE_ENV || "development";

const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  port: Number(process.env.PORT) || 8080,

  db: {
    host: process.env.MYSQLHOST || "localhost",
    port: Number(process.env.MYSQLPORT) || 3306,
    user: required("MYSQLUSER"),
    password: process.env.MYSQLPASSWORD || "",
    database: required("MYSQLDATABASE"),
    poolSize: Number(process.env.DB_POOL_SIZE) || 10,
    ssl: process.env.DB_SSL === "true",
    sslCa: (process.env.DB_SSL_CA || "").replace(/\\n/g, "\n"),
  },

  auth: {
    adminUsername: process.env.ADMIN_USERNAME || "",
    adminPasswordHash: process.env.ADMIN_PASSWORD_HASH || "",
    adminPassword: process.env.ADMIN_PASSWORD || "",
  },
};

env.jwt = {
  secret: required("JWT_SECRET"),
  ttlSeconds:
    (Number(process.env.JWT_EXPIRES_HOURS) || 8) * 60 * 60,
  cookieName: "ims.token",
};

module.exports = env;
