let app;
let ready;
 
module.exports = async (req, res) => {
  try {
    if (!ready) {
      const initDatabase = require("../src/config/initDatabase");
      ready = initDatabase();
    }
    await ready;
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