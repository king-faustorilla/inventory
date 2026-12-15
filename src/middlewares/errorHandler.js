const env = require("../config/env");
const AppError = require("../utils/AppError");

const notFound = (req, res, next) => next(new AppError("Page not found", 404));

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const status = err.statusCode || 500;
  if (status >= 500) console.error(err);

  // Don't leak internals (SQL errors, stack traces) to clients in production.
  const message =
    status >= 500 && env.isProduction ? "Something went wrong" : err.message;

  res.status(status).render("error", {
    status,
    message,
    stack: env.isProduction ? null : err.stack,
  });
};

module.exports = { notFound, errorHandler };
