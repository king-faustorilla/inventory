const MIN_PASSWORD = 4;
const MAX_PASSWORD = 72; // bcrypt ignores everything past 72 bytes

const passwordError = (password) =>
  typeof password !== "string" || password.length < MIN_PASSWORD || Buffer.byteLength(password) > MAX_PASSWORD
    ? `Password must be ${MIN_PASSWORD}–${MAX_PASSWORD} characters`
    : null;

const validateNewUser = (body = {}) => {
  const username = typeof body.username === "string" ? body.username.trim() : "";
  if (!/^[A-Za-z0-9_.-]{3,50}$/.test(username)) {
    return { error: "Username must be 3–50 characters: letters, numbers, . _ -" };
  }
  const error = passwordError(body.password);
  if (error) return { error };
  const role = body.role === undefined || body.role === "" ? "user" : body.role;
  if (role !== "user" && role !== "admin") return { error: "Role must be user or admin" };
  return { value: { username, password: body.password, role } };
};

const validatePasswordChange = (body = {}) => {
  const { currentPassword, newPassword, confirmPassword } = body;
  if (typeof currentPassword !== "string" || !currentPassword) {
    return { error: "Enter your current password" };
  }
  const error = passwordError(newPassword);
  if (error) return { error: error.replace("Password", "New password") };
  if (newPassword !== confirmPassword) return { error: "New passwords do not match" };
  if (newPassword === currentPassword) return { error: "New password must be different from the current one" };
  return { value: { currentPassword, newPassword } };
};

module.exports = { validateNewUser, validatePasswordChange };
