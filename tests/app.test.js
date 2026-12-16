const test = require("node:test");
const assert = require("node:assert");
const { installFakeRepositories } = require("./helpers");
const { products, users, activity } = installFakeRepositories();
const createApp = require("../src/app");

let server, base;

/** A tiny HTTP client with its own cookie jar, so admin and user can be logged in side by side. */
const client = () => {
  let cookie = "";
  return async (method, path, body) => {
    const res = await fetch(base + path, {
      method,
      redirect: "manual",
      headers: { cookie, ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}) },
      body: body ? new URLSearchParams(body).toString() : undefined,
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    return res;
  };
};

const admin = client();
const user = client();
const anon = client();
let productId;
const productsReset = (id) => { products.get(id).quantity = 50; }; // known starting point for the next step

test.before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

test("unauthenticated users are redirected to /login", async () => {
  const res = await anon("GET", "/");
  assert.strictEqual(res.status, 302);
  assert.strictEqual(res.headers.get("location"), "/login");
});

test("admin: bad credentials rejected, good ones log in", async () => {
  let res = await admin("POST", "/login", { username: "admin", password: "nope" });
  assert.strictEqual(res.status, 401);
  res = await admin("POST", "/login", { username: "admin", password: "secret123" });
  assert.strictEqual(res.status, 303);
  assert.strictEqual(res.headers.get("location"), "/");
});

test("dashboard shows 'No updates yet' before any change", async () => {
  const html = await (await admin("GET", "/")).text();
  assert.match(html, /Last updated/);
  assert.strictEqual((html.match(/No updates yet/g) || []).length, 2); // one row each for Paper and Plastic
  assert.match(html, /Users/); // admin nav link
});

test("admin product CRUD flow", async () => {
  let res = await admin("POST", "/products", { name: "", category: "Paper", quantity: "1" });
  assert.strictEqual(res.status, 400);

  const newForm = await (await admin("GET", "/products/new")).text();
  const submissionId = newForm.match(/name="id" value="([^"]+)"/)[1];
  const productData = {
    id: submissionId,
    name: "A4 Ream",
    category: "Paper",
    quantity: "5",
  };
  res = await admin("POST", "/products", productData);
  assert.strictEqual(res.headers.get("location"), "/products?category=Paper");
  res = await admin("POST", "/products", productData);
  assert.strictEqual(res.headers.get("location"), "/products?category=Paper");
  assert.strictEqual(products.size, 1);
  res = await admin("POST", "/products", { ...productData, quantity: "6" });
  assert.strictEqual(res.status, 409);
  assert.strictEqual(products.size, 1);
  [productId] = [...products.keys()];

  const html = await (await admin("GET", "/products?category=Paper")).text();
  assert.match(html, /A4 Ream/);
  assert.match(html, /⚠️ Low/);
  assert.match(html, /value="5"/);
  assert.match(html, /name="_method" value="DELETE"/);
  assert.match(html, /Add Product/);
  assert.match(html, /Actions/);
});

test("add product returns to the list it was started from; dashboard has no Add Product button", async () => {
  const dash = await (await admin("GET", "/")).text();
  assert.doesNotMatch(dash, /Add Product/);

  const form = await (await admin("GET", "/products/new?category=Plastic")).text();
  assert.match(form, /name="from" value="Plastic"/);
  assert.match(form, /<option value="Plastic" selected>/);

  // Started from Plastic, but saved as Paper: still goes back to the Plastic list.
  const res = await admin("POST", "/products", { name: "Odd item", category: "Paper", quantity: "3", from: "Plastic" });
  assert.strictEqual(res.headers.get("location"), "/products?category=Plastic");
  // An invalid `from` falls back to the product's own category.
  const res2 = await admin("POST", "/products", { name: "Other item", category: "Paper", quantity: "3", from: "evil" });
  assert.strictEqual(res2.headers.get("location"), "/products?category=Paper");
  for (const [id, p] of products) if (p.name === "Odd item" || p.name === "Other item") products.delete(id);
});

test("admin can create a regular user; validation and duplicates are enforced", async () => {
  let res = await admin("POST", "/admin/users", { username: "ab", password: "longenough1" });
  assert.strictEqual(res.status, 400);
  res = await admin("POST", "/admin/users", { username: "bob", password: "abc" });
  assert.strictEqual(res.status, 400);
  res = await admin("POST", "/admin/users", { username: "Admin", password: "longenough1" });
  assert.strictEqual(res.status, 409); // reserved admin name (case-insensitive)

  res = await admin("POST", "/admin/users", { username: "bob", password: "bobpass123" });
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /User &#34;bob&#34; created/);
  assert.strictEqual([...users.values()][0].created_by, "admin");
  assert.notStrictEqual([...users.values()][0].password_hash, "bobpass123"); // stored hashed

  res = await admin("POST", "/admin/users", { username: "bob", password: "bobpass123" });
  assert.strictEqual(res.status, 409);

  const page = await (await admin("GET", "/admin/users")).text();
  assert.match(page, /bob/);
});

test("regular user can log in and update quantity only", async () => {
  let res = await user("POST", "/login", { username: "bob", password: "bobpass123" });
  assert.strictEqual(res.headers.get("location"), "/");

  // list shows no admin controls
  const html = await (await user("GET", "/products?category=Paper")).text();
  assert.match(html, /A4 Ream/);
  assert.doesNotMatch(html, /Add Product/);
  assert.doesNotMatch(html, /Actions/);
  assert.doesNotMatch(html, /\/edit/);

  // one editable box per product and a single Update button (no per-row save buttons)
  assert.strictEqual((html.match(/name="quantities\[/g) || []).length, 1);
  assert.match(html, /name="_method" value="PATCH"/);
  assert.strictEqual((html.match(/<button[^>]*>Update</g) || []).length, 1);

  // bulk quantity update allowed
  res = await user("POST", "/products/quantities", { _method: "PATCH", category: "Paper", [`quantities[${productId}]`]: "50" });
  assert.strictEqual(res.headers.get("location"), "/products?category=Paper");
  assert.strictEqual(products.get(productId).quantity, 50);

  // everything else is forbidden
  assert.strictEqual((await user("GET", "/products/new")).status, 403);
  assert.strictEqual((await user("POST", "/products", { name: "x", category: "Paper", quantity: "1" })).status, 403);
  assert.strictEqual((await user("GET", `/products/${productId}/edit`)).status, 403);
  assert.strictEqual((await user("POST", `/products/${productId}?_method=PATCH`, { name: "x", category: "Paper", quantity: "1" })).status, 403);
  assert.strictEqual((await user("POST", `/products/${productId}?_method=DELETE`)).status, 403);
  assert.strictEqual((await user("GET", "/admin/users")).status, 403);
  assert.strictEqual((await user("POST", "/admin/users", { username: "eve", password: "evepass123" })).status, 403);
  assert.strictEqual(products.get(productId).name, "A4 Ream");
  assert.strictEqual(users.size, 1);
});

test("one Update saves every changed quantity at once", async () => {
  products.set("p2", { id: "p2", name: "Cups", category: "Paper", quantity: 3 });
  products.set("p3", { id: "p3", name: "Bags", category: "Paper", quantity: 7 });
  const q = (id, v) => ({ [`quantities[${id}]`]: v });
  const before = activity.length;

  // 3 rows submitted, 2 actually changed -> only those 2 are written and logged
  let res = await user("POST", "/products/quantities?_method=PATCH", {
    category: "Paper", ...q(productId, "50"), ...q("p2", "30"), ...q("p3", "7"),
  });
  assert.strictEqual(res.status, 302);
  assert.strictEqual(res.headers.get("location"), "/products?category=Paper");
  assert.strictEqual(products.get("p2").quantity, 30);
  assert.strictEqual(products.get("p3").quantity, 7);
  assert.strictEqual(activity.length - before, 1); // productId unchanged (50 -> 50), p2 changed, p3 unchanged
  assert.strictEqual(activity[activity.length - 1].detail, "3 → 30");

  res = await user("POST", "/products/quantities?_method=PATCH", {
    category: "Paper", ...q(productId, "51"), ...q("p2", "31"), ...q("p3", "8"),
  });
  assert.strictEqual(res.status, 302);
  assert.deepStrictEqual([productId, "p2", "p3"].map((id) => products.get(id).quantity), [51, 31, 8]);

  // all-or-nothing: one invalid value rejects the whole submission
  for (const bad of ["-1", "abc", "", "1.5"]) {
    res = await user("POST", "/products/quantities?_method=PATCH", {
      category: "Paper", ...q(productId, "99"), ...q("p2", bad),
    });
    assert.strictEqual(res.status, 400, `value ${JSON.stringify(bad)} should be rejected`);
    assert.strictEqual(products.get(productId).quantity, 51);
    assert.strictEqual(products.get("p2").quantity, 31);
  }

  // stale / unknown ids are ignored; nothing submitted is a harmless no-op; bad category falls back to /
  res = await user("POST", "/products/quantities?_method=PATCH", { category: "Paper", ...q("ghost", "5") });
  assert.strictEqual(res.status, 302);
  res = await user("POST", "/products/quantities?_method=PATCH", { category: "Paper" });
  assert.strictEqual(res.headers.get("location"), "/products?category=Paper");
  res = await user("POST", "/products/quantities?_method=PATCH", { category: "Metal", ...q("p3", "9") });
  assert.strictEqual(res.headers.get("location"), "/");

  // the admin can use it too
  res = await admin("POST", "/products/quantities?_method=PATCH", { category: "Paper", ...q("p3", "10") });
  assert.strictEqual(res.status, 302);
  assert.strictEqual(products.get("p3").quantity, 10);

  // leave state as the following tests expect it, with bob as the latest actor
  products.delete("p2");
  products.delete("p3");
  productsReset(productId);
  await user("POST", "/products/quantities?_method=PATCH", { category: "Paper", ...q(productId, "52") });
});

test("dashboard shows last update time and who did it", async () => {
  const html = await (await admin("GET", "/")).text();
  assert.match(html, /bob/); // latest change, by the regular user
  // Paper has a last-updated entry by bob; Plastic has never changed so still says "No updates yet"
  const rows = html.split("Last updated")[1].split("Browse by category")[0];
  assert.match(rows, /Paper[\s\S]*?by <strong>bob<\/strong>/);
  assert.strictEqual((rows.match(/No updates yet/g) || []).length, 1);
  assert.doesNotMatch(html, /A4 Ream/); // only the category is shown, not product details
  assert.strictEqual(activity[activity.length - 1].username, "bob");
  assert.strictEqual(activity[activity.length - 1].category, "Paper");
});

test("regular user can change their password", async () => {
  assert.strictEqual((await admin("GET", "/account/password")).status, 403); // admin password is env-managed
  assert.strictEqual((await user("GET", "/account/password")).status, 200);

  let res = await user("POST", "/account/password", { currentPassword: "wrong", newPassword: "newpass1234", confirmPassword: "newpass1234" });
  assert.strictEqual(res.status, 400);
  assert.match(await res.text(), /Current password is incorrect/);

  res = await user("POST", "/account/password", { currentPassword: "bobpass123", newPassword: "newpass1234", confirmPassword: "different" });
  assert.strictEqual(res.status, 400);
  res = await user("POST", "/account/password", { currentPassword: "bobpass123", newPassword: "abc", confirmPassword: "abc" });
  assert.strictEqual(res.status, 400);
  res = await user("POST", "/account/password", { currentPassword: "bobpass123", newPassword: "bobpass123", confirmPassword: "bobpass123" });
  assert.strictEqual(res.status, 400);

  res = await user("POST", "/account/password", { currentPassword: "bobpass123", newPassword: "newpass1234", confirmPassword: "newpass1234" });
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /Password updated/);

  // old password no longer works, new one does
  const fresh = client();
  assert.strictEqual((await fresh("POST", "/login", { username: "bob", password: "bobpass123" })).status, 401);
  assert.strictEqual((await fresh("POST", "/login", { username: "bob", password: "newpass1234" })).status, 303);
});

test("admin can create another admin; that admin can manage users and change own password", async () => {
  let res = await admin("POST", "/admin/users", { username: "carol", password: "carolpass1", role: "superuser" });
  assert.strictEqual(res.status, 400);
  res = await admin("POST", "/admin/users", { username: "carol", password: "carolpass1", role: "admin" });
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /Admin &#34;carol&#34; created/);
  const carol = [...users.values()].find((u) => u.username === "carol");
  assert.strictEqual(carol.role, "admin");

  const second = client();
  res = await second("POST", "/login", { username: "carol", password: "carolpass1" });
  assert.strictEqual(res.headers.get("location"), "/");
  assert.match(await (await second("GET", "/products?category=Paper")).text(), /Actions/); // full admin UI

  // built-in admin is env-managed; DB admin can change their own password
  assert.strictEqual((await admin("GET", "/account/password")).status, 403);
  assert.strictEqual((await second("GET", "/account/password")).status, 200);
  res = await second("POST", "/account/password", { currentPassword: "carolpass1", newPassword: "carolnew123", confirmPassword: "carolnew123" });
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /Password updated/);
  assert.strictEqual((await client()("POST", "/login", { username: "carol", password: "carolpass1" })).status, 401);
  assert.strictEqual((await client()("POST", "/login", { username: "carol", password: "carolnew123" })).status, 303);

  // the second admin can add and delete regular users
  res = await second("POST", "/admin/users", { username: "dave", password: "davepass123" });
  assert.strictEqual(res.status, 200);
  const dave = [...users.values()].find((u) => u.username === "dave");
  assert.strictEqual(dave.role, "user");
  res = await second("POST", `/admin/users/${dave.id}?_method=DELETE`);
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /User &#34;dave&#34; deleted/);
  assert.ok(![...users.values()].some((u) => u.username === "dave"));

  // regular users cannot delete anyone; unknown ids 404
  assert.strictEqual((await admin("POST", "/admin/users/ghost?_method=DELETE")).status, 404);
  const bob = [...users.values()].find((u) => u.username === "bob");
  assert.strictEqual((await user("POST", `/admin/users/${bob.id}?_method=DELETE`)).status, 403);
  assert.ok(users.has(bob.id));
  assert.strictEqual((await user("POST", `/admin/users/${carol.id}?_method=DELETE`)).status, 403);
  assert.ok(users.has(carol.id));

  // an admin can't delete their own account
  res = await second("POST", `/admin/users/${carol.id}?_method=DELETE`);
  assert.strictEqual(res.status, 403);
  assert.match(await res.text(), /can&#39;t delete your own account/);
  assert.ok(users.has(carol.id));

  // the UI offers Delete for other accounts (incl. admins) but not for yourself
  const page = await (await admin("GET", "/admin/users")).text();
  assert.ok(page.includes(`/admin/users/${carol.id}?_method=DELETE`));
  const carolPage = await (await second("GET", "/admin/users")).text();
  assert.ok(!carolPage.includes(`/admin/users/${carol.id}?_method=DELETE`));
  assert.ok(carolPage.includes(`/admin/users/${bob.id}?_method=DELETE`));

  // the built-in admin deletes another admin
  res = await admin("POST", `/admin/users/${carol.id}?_method=DELETE`);
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /Admin &#34;carol&#34; deleted/);
  assert.ok(!users.has(carol.id));

  // ...and the deleted admin's still-unexpired token stops working immediately
  res = await second("GET", "/admin/users");
  assert.strictEqual(res.status, 302);
  assert.strictEqual(res.headers.get("location"), "/login");
  assert.strictEqual((await client()("POST", "/login", { username: "carol", password: "carolnew123" })).status, 401);

  // one DB admin can delete another DB admin
  await admin("POST", "/admin/users", { username: "erin", password: "erinpass123", role: "admin" });
  await admin("POST", "/admin/users", { username: "frank", password: "frankpass1", role: "admin" });
  const erin = client();
  await erin("POST", "/login", { username: "erin", password: "erinpass123" });
  const frank = [...users.values()].find((u) => u.username === "frank");
  res = await erin("POST", `/admin/users/${frank.id}?_method=DELETE`);
  assert.strictEqual(res.status, 200);
  assert.ok(!users.has(frank.id));
  users.delete([...users.values()].find((u) => u.username === "erin").id); // restore state
});

test("JWT: cookie flags, bearer header, tampered and expired tokens", async () => {
  const jwt = require("jsonwebtoken");
  const res = await client()("POST", "/login", { username: "admin", password: "secret123" });
  const setCookie = res.headers.get("set-cookie");
  assert.match(setCookie, /^ims\.token\.v2=[\w-]+\.[\w-]+\.[\w-]+;/);
  assert.match(setCookie, /ims\.token=;/);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);
  assert.match(setCookie, /Path=\//i);
  const token = setCookie.split(";")[0].split("=")[1];

  const withHeader = (t) => fetch(base + "/", { redirect: "manual", headers: { authorization: `Bearer ${t}` } });
  assert.strictEqual((await withHeader(token)).status, 200);

  const forged = jwt.sign({ username: "admin", role: "admin" }, "wrong-secret", { subject: "env-admin" });
  assert.strictEqual((await withHeader(forged)).status, 302);
  assert.strictEqual((await withHeader(token.slice(0, -2) + "xx")).status, 302);

  const expired = jwt.sign({ username: "admin", role: "admin" }, "test-jwt-secret", { subject: "env-admin", expiresIn: -10 });
  assert.strictEqual((await withHeader(expired)).status, 302);

  // alg=none tokens are refused
  const none = Buffer.from('{"alg":"none","typ":"JWT"}').toString("base64url") + "." +
    Buffer.from('{"sub":"env-admin","username":"admin","role":"admin"}').toString("base64url") + ".";
  assert.strictEqual((await withHeader(none)).status, 302);
});

test("admin can still delete; missing pages are 404", async () => {
  let res = await admin("POST", `/products/${productId}`, { _method: "DELETE" });
  assert.strictEqual(res.headers.get("location"), "/products?category=Paper");
  assert.strictEqual(products.size, 0);
  assert.strictEqual(activity[activity.length - 1].action, "deleted"); // deletes are logged...
  assert.strictEqual(activity[activity.length - 1].category, "Paper"); // ...with their category
  assert.match(await (await admin("GET", "/")).text(), /Paper/);

  assert.strictEqual((await admin("GET", "/products")).headers.get("location"), "/");
  assert.strictEqual((await admin("GET", "/products/nope/edit")).status, 404);
  assert.strictEqual((await admin("GET", "/nope")).status, 404);
});

test("logout ends the session", async () => {
  assert.strictEqual((await admin("GET", "/logout")).status, 302);
  assert.strictEqual((await admin("GET", "/")).headers.get("location"), "/login");
});
