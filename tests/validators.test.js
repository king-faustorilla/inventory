const test = require("node:test");
const assert = require("node:assert");
const { validateProduct, validateQuantities } = require("../src/validators/product.validator");
const { validateNewUser, validatePasswordChange } = require("../src/validators/user.validator");

test("validateProduct accepts valid input and trims the name", () => {
  const { value, error } = validateProduct({ name: "  A4 Ream ", category: "Paper", quantity: "12" });
  assert.strictEqual(error, undefined);
  assert.deepStrictEqual(value, { name: "A4 Ream", category: "Paper", quantity: 12 });
});

test("validateProduct rejects bad category, name and quantity", () => {
  assert.ok(validateProduct({ name: "x", category: "Metal", quantity: 1 }).error);
  assert.ok(validateProduct({ name: "  ", category: "Paper", quantity: 1 }).error);
  assert.ok(validateProduct({ name: "x", category: "Paper", quantity: -1 }).error);
  assert.ok(validateProduct({ name: "x", category: "Paper", quantity: "1.5" }).error);
});

test("blank quantity is rejected, not treated as 0", () => {
  assert.ok(validateProduct({ name: "x", category: "Paper", quantity: "" }).error);
  assert.ok(validateProduct({ name: "x", category: "Paper", quantity: "   " }).error);
  assert.strictEqual(validateProduct({ name: "x", category: "Paper", quantity: "0" }).value.quantity, 0);
});

test("validateQuantities", () => {
  assert.deepStrictEqual(validateQuantities({ a: "0", b: "12" }).value, { a: 0, b: 12 });
  assert.deepStrictEqual(validateQuantities(undefined).value, {});
  assert.ok(validateQuantities({ a: "1", b: "abc" }).error); // all-or-nothing
  assert.ok(validateQuantities({ a: "" }).error);
  assert.ok(validateQuantities({ a: "-3" }).error);
  assert.ok(validateQuantities("nope").error);
  assert.ok(validateQuantities(["1"]).error);
  assert.ok(validateQuantities({ a: ["1"] }).error);
  const tooMany = Object.fromEntries(Array.from({ length: 501 }, (_, i) => [`id${i}`, "1"]));
  assert.ok(validateQuantities(tooMany).error);
});

test("validateNewUser", () => {
  assert.deepStrictEqual(validateNewUser({ username: " bob_1 ", password: "password1" }).value, { username: "bob_1", password: "password1", role: "user" });
  assert.ok(validateNewUser({ username: "a b", password: "password1" }).error);
  assert.ok(validateNewUser({ username: "bob", password: "abc" }).error);
  assert.ok(validateNewUser({ username: "bob", password: "x".repeat(73) }).error);
  assert.strictEqual(validateNewUser({ username: "bob", password: "password1" }).value.role, "user");
  assert.strictEqual(validateNewUser({ username: "bob", password: "password1", role: "admin" }).value.role, "admin");
  assert.ok(validateNewUser({ username: "bob", password: "password1", role: "root" }).error);
});

test("validatePasswordChange", () => {
  assert.ok(validatePasswordChange({ currentPassword: "", newPassword: "newpass123", confirmPassword: "newpass123" }).error);
  assert.match(validatePasswordChange({ currentPassword: "a", newPassword: "abc", confirmPassword: "abc" }).error, /^New password/);
  assert.ok(validatePasswordChange({ currentPassword: "a", newPassword: "newpass123", confirmPassword: "nope" }).error);
  assert.ok(validatePasswordChange({ currentPassword: "samepass123", newPassword: "samepass123", confirmPassword: "samepass123" }).error);
  assert.ok(validatePasswordChange({ currentPassword: "old", newPassword: "newpass123", confirmPassword: "newpass123" }).value);
});
