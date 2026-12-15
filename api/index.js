// Vercel serverless entry: every request is routed here (see vercel.json).
// Connects to the database and creates missing tables on the first request of each cold start.
let app;
let ready;

const withTimeout = (promise, ms, label) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`${label} timed out after ${ms / 1000}s`)), ms)),
  ]);

module.exports = async (req, res) => {
  try {
    if (!ready) {
      const initDatabase = require("../src/config/initDatabase");
      ready = initDatabase();
    }
    await withTimeout(ready, 20000, "Database startup");
    if (!app) app = require("../src/app")();
  } catch (err) {
    ready = undefined; // retry on the next request
    console.error("Startup failed:", err);
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/plain");
    return res.end("Server failed to start. Check the function logs.");
  }
  return app(req, res);
};
