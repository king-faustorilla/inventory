// // 
// const bcrypt = require("bcryptjs");
// const env = require("../config/env");
// const userRepository = require("../repositories/user.repository");

// const ROUNDS = 12;

// // Environment-based admin account is optional.
// const adminHash = env.auth.adminPasswordHash
//   ? env.auth.adminPasswordHash
//   : env.auth.adminPassword
//     ? bcrypt.hashSync(env.auth.adminPassword, ROUNDS)
//     : null;

// const dummyHash = bcrypt.hashSync("not-a-real-password", ROUNDS);

// const hashPassword = (password) => bcrypt.hash(password, ROUNDS);

// const authenticate = async (username, password) => {
//   if (
//     typeof username !== "string" ||
//     typeof password !== "string" ||
//     !username.trim() ||
//     !password
//   ) {
//     return null;
//   }

//   // Check environment-based admin only when fully configured.
//   if (
//     adminHash &&
//     env.auth.adminUsername &&
//     username === env.auth.adminUsername
//   ) {
//     const valid = await bcrypt.compare(password, adminHash);

//     return valid
//       ? { username, role: "admin" }
//       : null;
//   }

//   // Otherwise authenticate against MySQL.
//   const user = await userRepository.findByUsername(username);

//   const valid = await bcrypt.compare(
//     password,
//     user ? user.password_hash : dummyHash
//   );

//   if (!user || !valid) {
//     return null;
//   }

//   return {
//     id: user.id,
//     username: user.username,
//     role: user.role,
//   };
// };

// module.exports = {
//   authenticate,
//   hashPassword,
// };

const bcrypt = require("bcryptjs");
const env = require("../config/env");
const userRepository = require("../repositories/user.repository");

const ROUNDS = 12;

// Environment-based admin account is optional.
const adminHash = env.auth.adminPasswordHash
  ? env.auth.adminPasswordHash
  : env.auth.adminPassword
    ? bcrypt.hashSync(env.auth.adminPassword, ROUNDS)
    : null;

const dummyHash = bcrypt.hashSync("not-a-real-password", ROUNDS);

const hashPassword = (password) => bcrypt.hash(password, ROUNDS);

const authenticate = async (username, password) => {
  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    !username.trim() ||
    !password
  ) {
    return null;
  }

  // Check environment-based admin only when fully configured.
  if (
    adminHash &&
    env.auth.adminUsername &&
    username === env.auth.adminUsername
  ) {
    const valid = await bcrypt.compare(password, adminHash);

    return valid
      ? { username, role: "admin" }
      : null;
  }

  // Otherwise authenticate against MySQL.
  const user = await userRepository.findByUsername(username);

  const valid = await bcrypt.compare(
    password,
    user ? user.password_hash : dummyHash
  );

  if (!user || !valid) {
    return null;
  }

  return {
    id: user.id,
    username: user.username,
    role: user.role,
  };
};

module.exports = {
  authenticate,
  hashPassword,
};
