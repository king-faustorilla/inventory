const { CATEGORIES, LOW_STOCK_THRESHOLD } = require("../constants/product");

// Values every view needs, so controllers don't pass them one by one.
module.exports = (req, res, next) => {
  const user = req.user || null;
  res.locals.user = user;
  res.locals.isAdmin = !!user && user.role === "admin";
  res.locals.categories = CATEGORIES;
  res.locals.lowStockThreshold = LOW_STOCK_THRESHOLD;
  next();
};
