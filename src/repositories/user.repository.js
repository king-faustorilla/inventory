const { sequelize, User } = require("../models");

const findByUsername = async (username) => (await User.findOne({ where: { username }, raw: true })) || null;

const findById = async (id) => (await User.findByPk(id, { raw: true })) || null;

/** Admins first, then newest first. Password hashes are never returned. */
const findAll = () =>
  User.findAll({
    attributes: ["id", "username", "role", "created_by", "created_at"],
    order: [[sequelize.literal("role = 'admin'"), "DESC"], ["created_at", "DESC"]],
    raw: true,
  });

const create = async ({ id, username, passwordHash, role = "user", createdBy }) => {
  await User.create({ id, username, password_hash: passwordHash, role, created_by: createdBy });
};

/** Deletes any account (user or admin). Returns true if a row was removed. */
const remove = async (id) => (await User.destroy({ where: { id } })) > 0;

const updatePassword = async (id, passwordHash) => {
  await User.update({ password_hash: passwordHash }, { where: { id } });
};

module.exports = { findByUsername, findById, findAll, create, updatePassword, remove };
