const { randomUUID } = require("crypto");
const bcrypt = require("bcryptjs");
const env = require("../config/env");
const userRepository = require("../repositories/user.repository");
const authService = require("./auth.service");
const AppError = require("../utils/AppError");

const listUsers = () => userRepository.findAll();

const createUser = async ({ username, password, role = "user" }, createdBy) => {
  if (username.toLowerCase() === env.auth.adminUsername.toLowerCase()) {
    throw new AppError("That username is reserved", 409);
  }
  if (await userRepository.findByUsername(username)) {
    throw new AppError("That username is already taken", 409);
  }
  const passwordHash = await authService.hashPassword(password);
  try {
    await userRepository.create({ id: randomUUID(), username, passwordHash, role, createdBy });
  } catch (err) {
    // Lost a race with another request creating the same username.
    if (err.code === "ER_DUP_ENTRY") throw new AppError("That username is already taken", 409);
    throw err;
  }
};

const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await userRepository.findById(userId);
  if (!user) throw new AppError("User not found", 404);
  if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
    throw new AppError("Current password is incorrect", 400);
  }
  await userRepository.updatePassword(userId, await authService.hashPassword(newPassword));
};

/**
 * Admins can delete regular users and other admins, but not their own account
 * (so the system can't be left without a way to manage users).
 * The built-in .env admin has no database row, so it can never be deleted here.
 */
const deleteUser = async (userId, actingUser) => {
  if (actingUser.id && actingUser.id === userId) {
    throw new AppError("You can't delete your own account", 403);
  }
  const user = await userRepository.findById(userId);
  if (!user) throw new AppError("User not found", 404);
  await userRepository.remove(userId);
  return user;
};

module.exports = { listUsers, createUser, changePassword, deleteUser };
