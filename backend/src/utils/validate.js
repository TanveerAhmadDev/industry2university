const ApiError = require('./ApiError');

function requireFields(body, fields) {
  const missing = fields.filter(
    (f) => body[f] === undefined || body[f] === null || body[f] === ''
  );
  if (missing.length) {
    throw new ApiError(400, `Missing required field(s): ${missing.join(', ')}`);
  }
}

function requireIdArray(value, name) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new ApiError(400, `${name} must be a non-empty array`);
  }
  const ids = [...new Set(value.map(Number))];
  if (ids.some((n) => !Number.isInteger(n) || n <= 0)) {
    throw new ApiError(400, `${name} must contain valid ids`);
  }
  return ids;
}

module.exports = { requireFields, requireIdArray };
