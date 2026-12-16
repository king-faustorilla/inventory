const express = require("express");
const path = require("path");
const methodOverride = require("method-override");

const cookieParser = require("cookie-parser");
const { authenticate } = require("./middlewares/auth");
const locals = require("./middlewares/locals");
const routes = require("./routes");
const { notFound, errorHandler } = require("./middlewares/errorHandler");

// Builds the Express app without starting a listener (keeps it testable).
const createApp = () => {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1); // behind Vercel's proxy, so req.secure is correct over HTTPS
  app.set("view engine", "ejs");
  app.set("views", path.join(__dirname, "views"));

  app.use(express.static(path.join(__dirname, "..", "public")));
  app.use(express.urlencoded({ extended: true }));
  app.use(
    methodOverride((req) => {
      const bodyMethod = req.body && req.body._method;
      return bodyMethod || (req.query && req.query._method);
    })
  );
  app.use(cookieParser());
  app.use(authenticate);
  app.use(locals);

  app.use(routes);
  app.use(notFound);
  app.use(errorHandler);

  return app;
};

module.exports = createApp;
