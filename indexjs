const express = require("express");
const app = express();
const mysql = require("mysql2");
const path = require("path");
const methodoverride = require("method-override");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const { faker } = require("@faker-js/faker");
require("dotenv").config();

app.use(methodoverride("_method"));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "/views"));

app.use(
  session({
    secret: "inventory_secret_key",
    resave: false,
    saveUninitialized: false,
  })
);

console.log("MYSQLHOST =", process.env.MYSQLHOST);
console.log("MYSQLUSER =", process.env.MYSQLUSER);
console.log("MYSQLDATABASE =", process.env.MYSQLDATABASE);
console.log("MYSQLPORT =", process.env.MYSQLPORT);

const connection = mysql.createConnection({
  host: process.env.MYSQLHOST,
  user: process.env.MYSQLUSER,
  password: process.env.MYSQLPASSWORD,
  database: process.env.MYSQLDATABASE,
  port: process.env.MYSQLPORT,
});

const isLoggedIn = (req, res, next) => {
  if (!req.session.user) return res.redirect("/login");
  next();
};

app.get("/login", (req, res) => {
  if (req.session.user) return res.redirect("/");
  res.render("login.ejs", { error: null });
});

app.post("/login", (req, res) => {
  const { username, password } = req.body;

  const ADMIN_USER = "King";
  const ADMIN_PASS = "king123";

  if (username === ADMIN_USER && password === ADMIN_PASS) {
    req.session.user = { username: ADMIN_USER };
    return res.redirect("/");
  }
  res.render("login.ejs", { error: "Invalid username or password" });
});

app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/login");
});

app.get("/", isLoggedIn, (req, res) => {
  const q = "SELECT count(*) AS total FROM products";
  const lowQ = "SELECT count(*) AS low FROM products WHERE quantity < 10";

  connection.query(q, (err, result) => {
    if (err) return res.send(err);
    const count = result[0].total;

    connection.query(lowQ, (err2, result2) => {
      if (err2) return res.send(err2);
      const lowStock = result2[0].low;
      res.render("home.ejs", { count, lowStock, user: req.session.user });
    });
  });
});

// Products list — always prefer category filter (Paper / Plastic from dashboard)
app.get("/products", isLoggedIn, (req, res) => {
  let { category, search } = req.query;

  // No bare /products listing on front-end flow: if no category, send to dashboard
  if (!category || category === "all") {
    return res.redirect("/");
  }

  let q = "SELECT * FROM products WHERE 1=1";
  const params = [];

  q += " AND category = ?";
  params.push(category);

  if (search) {
    q += " AND name LIKE ?";
    params.push(`%${search}%`);
  }

  connection.query(q, params, (err, products) => {
    if (err) return res.send(err);
    res.render("showproducts.ejs", {
      products,
      category,
      search,
      user: req.session.user,
    });
  });
});

app.get("/products/new", isLoggedIn, (req, res) => {
  res.render("new.ejs", { user: req.session.user });
});

app.post("/products", isLoggedIn, (req, res) => {
  const { name, category, quantity } = req.body;
  const id = faker.string.uuid();
  const q = `INSERT INTO products (id, name, category, quantity) VALUES (?, ?, ?, ?)`;

  connection.query(q, [id, name, category, quantity], (err) => {
    if (err) return res.send(err);
    // Redirect to that category list, not bare /products
    res.redirect(`/products?category=${encodeURIComponent(category)}`);
  });
});

app.get("/products/:id/edit", isLoggedIn, (req, res) => {
  const { id } = req.params;
  connection.query(`SELECT * FROM products WHERE id = ?`, [id], (err, result) => {
    if (err) return res.send(err);
    res.render("edit.ejs", { product: result[0], user: req.session.user });
  });
});

// Quick quantity update from product list (inline)
app.patch("/products/:id/quantity", isLoggedIn, (req, res) => {
  const { id } = req.params;
  const quantity = parseInt(req.body.quantity, 10);
  if (Number.isNaN(quantity) || quantity < 0) {
    return res.redirect("back");
  }

  connection.query(
    `SELECT category FROM products WHERE id = ?`,
    [id],
    (err, rows) => {
      if (err) return res.send(err);
      const cat = rows[0] && rows[0].category;

      connection.query(
        `UPDATE products SET quantity = ? WHERE id = ?`,
        [quantity, id],
        (err2) => {
          if (err2) return res.send(err2);
          if (cat) {
            return res.redirect(`/products?category=${encodeURIComponent(cat)}`);
          }
          res.redirect("/");
        }
      );
    }
  );
});

app.patch("/products/:id", isLoggedIn, (req, res) => {
  const { id } = req.params;
  const { name, category, quantity } = req.body;
  const q = `UPDATE products SET name=?, category=?, quantity=? WHERE id=?`;

  connection.query(q, [name, category, quantity, id], (err) => {
    if (err) return res.send(err);
    res.redirect(`/products?category=${encodeURIComponent(category)}`);
  });
});

app.delete("/products/:id", isLoggedIn, (req, res) => {
  const { id } = req.params;
  // Look up category first so we can redirect back to the same list
  connection.query(`SELECT category FROM products WHERE id = ?`, [id], (err, rows) => {
    if (err) return res.send(err);
    const cat = rows[0] && rows[0].category;

    connection.query(`DELETE FROM products WHERE id = ?`, [id], (err2) => {
      if (err2) return res.send(err2);
      if (cat) {
        return res.redirect(`/products?category=${encodeURIComponent(cat)}`);
      }
      res.redirect("/");
    });
  });
});

app.listen(8080, () => {
  console.log("Server is running on port 8080");
});
