const env = require("./config/env");
const { sequelize } = require("./models");
const initDatabase = require("./config/initDatabase");
const createApp = require("./app");

const start = async () => {
  // First run: creates the database and all tables automatically.
  await initDatabase();
  console.log("Database ready (tables created if they were missing)");

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port} [${env.nodeEnv}]`);
  });

  // Graceful shutdown: stop accepting requests, then close the DB connections.
  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await sequelize.close();
      process.exit(0);
    });
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
};

start().catch((err) => {
  console.error("Failed to start:", err);
  process.exit(1);
});
