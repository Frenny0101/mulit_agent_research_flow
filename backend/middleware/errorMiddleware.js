const { sendError } = require("../utils/response");

function notFound(req, res) {
  return sendError(res, 404, `Route not found: ${req.originalUrl}`);
}

function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || 500;
  return sendError(res, statusCode, err.message || "Internal server error.");
}

module.exports = {
  notFound,
  errorHandler,
};
