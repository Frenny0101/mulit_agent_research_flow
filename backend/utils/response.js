function sendSuccess(res, statusCode, payload) {
  return res.status(statusCode).json(payload);
}

function sendError(res, statusCode, message) {
  return res.status(statusCode).json({ error: message });
}

module.exports = {
  sendSuccess,
  sendError,
};
