// Vercel serverless entry: every request is routed here (see vercel.json).
// Startup errors are logged and shown instead of a bare 500; progress lines help find hangs.
let app;
let ready;

const withTimeout = (promise, ms, label) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`${label} timed out after ${ms / 1000}s`)), ms)),
  ]);

module.exports = async (req, res) => {
  // Health check that touches nothing else: https://<your-site>/__ping
  if (req.url && req.url.startsWith("/__ping")) {
    res.setHeader("Content-Type", "text/plain");
    return res.end("pong " + new Date().toISOString());
  }
  try {
    if (!ready) {
      console.log("[boot] loading modules");
      const initDatabase = require("../src/config/initDatabase");
      console.log("[boot] connecting to database");
      ready = initDatabase();
    }
    await withTimeout(ready, 20000, "Database startup");
    console.log("[boot] database ready");
    if (!app) app = require("../src/app")();
  } catch (err) {
    ready = undefined; // retry on the next request
    console.error("Startup failed:", err);
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/plain");
    return res.end(`Startup failed: ${err.code || ""} ${err.message}`);
  }
  return app(req, res);
};