const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { sendSuccess, sendError } = require("../utils/response");
const { generateToken } = require("../utils/token");
const { validateRegisterInput, validateLoginInput } = require("../utils/validation");

// POST /api/auth/register
async function register(req, res) {
  try {
    const name = (req.body?.name || "").trim();
    const email = (req.body?.email || "").trim().toLowerCase();
    const phone = (req.body?.phone || "").trim();
    const password = req.body?.password || "";
    const confirmPassword = req.body?.confirm_password || "";

    const validationError = validateRegisterInput({
      name,
      email,
      phone,
      password,
      confirm_password: confirmPassword,
    });
    if (validationError) {
      return sendError(res, 400, validationError);
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return sendError(res, 409, "An account with this email already exists.");
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      phone,
      password_hash: passwordHash,
      created_at: new Date().toISOString(),
    });

    const safeUser = user.toSafeJSON();
    const token = generateToken(safeUser);

    return sendSuccess(res, 201, { user: safeUser, token });
  } catch (err) {
    if (err.code === 11000) {
      return sendError(res, 409, "An account with this email already exists.");
    }
    return sendError(res, 500, err.message || "Failed to create account.");
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const email = (req.body?.email || "").trim().toLowerCase();
    const password = req.body?.password || "";

    const validationError = validateLoginInput({ email, password });
    if (validationError) {
      return sendError(res, 400, validationError);
    }

    const user = await User.findOne({ email });
    if (!user) {
      return sendError(res, 401, "Invalid email or password.");
    }

    const isMatch = await bcrypt.compare(password, user.password_hash || "");
    if (!isMatch) {
      return sendError(res, 401, "Invalid email or password.");
    }

    const safeUser = user.toSafeJSON();
    const token = generateToken(safeUser);

    return sendSuccess(res, 200, { user: safeUser, token });
  } catch (err) {
    return sendError(res, 500, err.message || "Failed to sign in.");
  }
}

module.exports = {
  register,
  login,
};
