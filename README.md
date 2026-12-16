# Inventory Management System

Node.js · Express 5 · EJS · Sequelize · MySQL · JWT auth. Role-based login, product CRUD, category filter (Paper / Plastic), low-stock tracking, activity tracking.

## Roles

| Role | How it's created | Can do |
|------|------------------|--------|
| **Admin** (built-in) | `ADMIN_USERNAME` + `ADMIN_PASSWORD_HASH` in `.env` | Everything: products, quantities, create/delete users, create/delete other admins. Password is managed in `.env` |
| **Admin** (additional) | Created by any admin at **/admin/users** | Same as above, plus change own password at **/account/password**. Can be deleted by any other admin |
| **User** | Created by an admin at **/admin/users** | View products and **update quantities only**; change own password at **/account/password** |

The dashboard shows when inventory was last changed and by whom (from the `activity_log` table: product added, edited, quantity changed, deleted). The built-in admin's password is managed through `.env`, so it has no change-password page; admins created in the UI do.

## Quick start

```bash
cp .env.example .env        # then fill in values
npm install
npm run dev                 # http://localhost:8080 — creates the database + tables on first start
npm run db:seed             # optional sample data
npm test
```

### Database (Sequelize)

Models live in `src/models/` (`Product`, `User`, `ActivityLog`). On every start, `src/config/initDatabase.js`
creates the MySQL database if it's missing (when the DB user is allowed to) and runs `sequelize.sync()`,
which creates any missing tables and leaves existing tables and data untouched. There is nothing to run
by hand on first launch. If you later change a model, `sync()` will not alter existing tables; apply that
change yourself (or add a migration tool such as `sequelize-cli`).

### Authentication (JWT)

`POST /login` verifies the password and sets an **HttpOnly, SameSite=Lax** cookie `ims.token.v2` holding a signed
JWT (HS256, `JWT_SECRET`, lifetime `JWT_EXPIRES_HOURS`, default 8). Every request is authenticated from that
cookie, or from an `Authorization: Bearer <token>` header. Accounts stored in the database are re-checked on
each request, so a deleted user or admin loses access immediately even if their token hasn't expired.
`/logout` clears the cookie.

Generate a password hash for `ADMIN_PASSWORD_HASH`:

```bash
node -e "console.log(require('bcryptjs').hashSync('your-password', 12))"
```

## Architecture

Requests flow one way through the layers; each layer only knows the one below it.

```
route → controller → service → repository → Sequelize model → MySQL
          │             │
          │             └─ business rules, throws AppError
          └─ HTTP only: parse input, validate, render/redirect
```

```text
.
├── src/
│   ├── server.js            # entry: listen + graceful shutdown
│   ├── app.js               # createApp(): middleware + routes (testable, no listener)
│   ├── config/              # env.js (validated env), database.js (Sequelize), initDatabase.js (auto-create tables)
│   ├── models/              # Sequelize models (product, user, activityLog)
│   ├── constants/           # categories, low-stock threshold
│   ├── routes/              # URL → controller mapping; index.js applies auth guard
│   ├── controllers/         # thin HTTP handlers (auth, dashboard, product, admin, account)
│   ├── services/            # business logic (product, auth, token, user, activity)
│   ├── repositories/        # all SQL lives here (product, user, activity)
│   ├── validators/          # input validation / normalization
│   ├── middlewares/         # JWT auth, view locals, notFound + errorHandler
│   ├── utils/               # AppError
│   └── views/               # EJS: auth/, dashboard/, products/, partials/
├── public/                  # static assets (css/, js/)
├── db/                      # seed.js
├── tests/                   # node:test unit + HTTP integration tests
├── .env.example
└── package.json
```

### Adding a feature (e.g. suppliers)

1. `models/supplier.model.js` (Sequelize model; the table is created automatically on next start)
2. `repositories/supplier.repository.js` (SQL)
3. `services/supplier.service.js` (rules)
4. `validators/supplier.validator.js`
5. `controllers/supplier.controller.js`
6. `routes/supplier.routes.js`, mounted in `routes/index.js`
7. `views/suppliers/*.ejs`

## Routes

| Method | Route                     | Description                         |
|--------|---------------------------|-------------------------------------|
| GET    | /login                    | Login page                          |
| POST   | /login                    | Authenticate                        |
| GET    | /logout                   | Log out                             |
| GET    | /                         | Dashboard                           |
| GET    | /products?category=Paper  | List (category required)            |
| GET    | /products/new             | New product form                    |
| POST   | /products                 | Create                              |
| GET    | /products/:id/edit        | Edit form                           |
| PATCH  | /products/:id             | Update                              |
| PATCH  | /products/quantities      | Save all changed quantities at once |
| DELETE | /products/:id             | Delete                              |
| GET    | /admin/users              | List users + create form (admin)    |
| POST   | /admin/users              | Create user or admin (admin)        |
| DELETE | /admin/users/:id          | Delete a user or another admin (admin; not yourself) |
| GET    | /account/password         | Change-password form (user/admin)   |
| POST   | /account/password         | Change own password (user/admin)    |

Permissions: `GET /products` and `PATCH /products/quantities` are open to any logged-in user; the other `/products` routes and `/admin/*` are admin-only; `/account/*` is for database accounts (users and UI-created admins), not the built-in `.env` admin. Enforced server-side by `requireRole()`, not just by hiding buttons.

(PATCH/DELETE are sent from forms using a hidden `_method` field; query-string overrides remain supported for existing callers.)

## Production notes

- Set `NODE_ENV=production` (secure cookies, hides error details). Behind a proxy/HTTPS, also add `app.set("trust proxy", 1)`.
- Tokens are stateless, so this scales across processes with no shared session store; just give every instance the same `JWT_SECRET`.
- The cookie is SameSite=Lax, which blocks cross-site form posts in modern browsers; still add CSRF tokens (e.g. a token per form) before exposing publicly.
