const { verifyToken } = require("../utils/token");
const { sendError } = require("../utils/response");

function protect(req, res, next) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return sendError(res, 401, "Not authorized. Token missing.");
  }

  const token = authHeader.slice(7).trim();
  try {
    req.user = verifyToken(token);
    return next();
  } catch {
    return sendError(res, 401, "Not authorized. Invalid or expired token.");
  }
}

module.exports = { protect };
