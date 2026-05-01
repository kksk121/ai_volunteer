const { DISCLAIMER } = require('./constants');

function ok(res, data = {}) {
  return res.json(data);
}

function fail(res, status, message, details) {
  return res.status(status).json({
    success: false,
    ok: false,
    message,
    details,
    disclaimer: DISCLAIMER
  });
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { ok, fail, asyncHandler };
