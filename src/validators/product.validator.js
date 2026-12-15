const { CATEGORIES } = require("../constants/product");

const MAX_NAME_LENGTH = 255;

const parseQuantity = (raw) => {
  // Number("") is 0, which would silently wipe stock — treat blanks as invalid.
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  if (typeof raw === "string" && raw.trim() === "") return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : null;
};

const MAX_BULK_UPDATES = 500;

/** Validates and normalizes product form input. Returns { value } or { error }. */
const validateProduct = (body = {}) => {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const category = body.category;
  const quantity = parseQuantity(body.quantity);

  if (!name || name.length > MAX_NAME_LENGTH) {
    return { error: `Name is required (max ${MAX_NAME_LENGTH} characters)` };
  }
  if (!CATEGORIES.includes(category)) {
    return { error: `Category must be one of: ${CATEGORIES.join(", ")}` };
  }
  if (quantity === null) {
    return { error: "Quantity must be a whole number, 0 or greater" };
  }
  return { value: { name, category, quantity } };
};

/**
 * Validates the bulk quantity form: { "<productId>": "<quantity>", ... }.
 * All-or-nothing: one bad value rejects the whole submission.
 * Returns { value: { [id]: number } } or { error }.
 */
const validateQuantities = (quantities) => {
  if (quantities === undefined) return { value: {} };
  if (quantities === null || typeof quantities !== "object" || Array.isArray(quantities)) {
    return { error: "Invalid quantities submitted" };
  }
  const entries = Object.entries(quantities);
  if (entries.length > MAX_BULK_UPDATES) {
    return { error: `Too many products in one update (max ${MAX_BULK_UPDATES})` };
  }
  const value = {};
  for (const [id, raw] of entries) {
    const quantity = parseQuantity(raw);
    if (quantity === null) return { error: "Quantities must be whole numbers, 0 or greater" };
    value[id] = quantity;
  }
  return { value };
};

const isValidCategory = (category) => CATEGORIES.includes(category);

module.exports = { validateProduct, validateQuantities, isValidCategory };
