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
  // TEMPORARY diagnostics: /__diag?step=env|models|tcp|db  (remove once the site works)
  if (req.url && req.url.startsWith("/__diag")) {
    const step = new URL(req.url, "http://x").searchParams.get("step") || "env";
    res.setHeader("Content-Type", "text/plain");
    const done = (msg) => res.end(`${step}: ${msg}`);
    try {
      if (step === "env") {
        const env = require("../src/config/env");
        return done(`ok (db host ${env.db.host}:${env.db.port}, ssl ${env.db.ssl}, ca ${env.db.sslCa ? "set" : "missing"})`);
      }
      if (step === "models") {
        require("../src/models");
        return done("ok");
      }
      if (step === "tcp") {
        const env = require("../src/config/env");
        const net = require("net");
        const started = Date.now();
        const result = await new Promise((resolve) => {
          const sock = net.connect({ host: env.db.host, port: env.db.port, timeout: 8000 });
          sock.on("connect", () => { sock.destroy(); resolve(`connected in ${Date.now() - started}ms`); });
          sock.on("timeout", () => { sock.destroy(); resolve("TIMEOUT (no answer in 8s)"); });
          sock.on("error", (e) => resolve(`ERROR ${e.code || ""} ${e.message}`));
        });
        return done(result);
      }
      if (step === "db") {
        const initDatabase = require("../src/config/initDatabase");
        await withTimeout(initDatabase(), 15000, "initDatabase");
        return done("ok");
      }
      return done("unknown step");
    } catch (err) {
      return done(`FAILED ${err.code || ""} ${err.message}`);
    }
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