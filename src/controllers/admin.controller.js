const userService = require("../services/user.service");
const AppError = require("../utils/AppError");
const { validateNewUser } = require("../validators/user.validator");

const renderUsers = async (res, { status = 200, error = null, success = null, form = {} } = {}) => {
  const users = await userService.listUsers();
  res.status(status).render("admin/users", { users, error, success, form });
};

const listUsers = (req, res) => renderUsers(res);

const createUser = async (req, res) => {
  const { value, error } = validateNewUser(req.body);
  if (error) return renderUsers(res, { status: 400, error, form: req.body });

  try {
    await userService.createUser(value, req.user.username);
  } catch (err) {
    if (err instanceof AppError && err.statusCode === 409) {
      return renderUsers(res, { status: 409, error: err.message, form: req.body });
    }
    throw err;
  }
  await renderUsers(res, { success: `${value.role === "admin" ? "Admin" : "User"} "${value.username}" created` });
};

const deleteUser = async (req, res) => {
  try {
    const user = await userService.deleteUser(req.params.id, req.user);
    await renderUsers(res, { success: `${user.role === "admin" ? "Admin" : "User"} "${user.username}" deleted` });
  } catch (err) {
    if (err instanceof AppError && (err.statusCode === 404 || err.statusCode === 403)) {
      return renderUsers(res, { status: err.statusCode, error: err.message });
    }
    throw err;
  }
};

module.exports = { listUsers, createUser, deleteUser };
