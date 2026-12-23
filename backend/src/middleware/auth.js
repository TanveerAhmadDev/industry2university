const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { asyncHandler } = require('../utils/wrap');

const USER_SQL = `
  SELECT u.id, u.name, u.email, u.role,
         un.id AS admin_university_id,
         s.id AS student_id, s.university_id AS student_university_id,
         s.department, s.skills,
         COALESCE(un.name, su.name) AS university_name
  FROM users u
  LEFT JOIN universities un ON un.admin_id = u.id
  LEFT JOIN students s ON s.user_id = u.id
  LEFT JOIN universities su ON su.id = s.university_id
  WHERE u.id = $1`;

/** Shared by the REST middleware and the Socket.IO handshake. */
async function userFromToken(token) {
  if (!token) throw new ApiError(401, 'Authentication required');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Invalid or expired token');
  }

  // Download links are signed with the same secret but are not logins
  if (payload.purpose) throw new ApiError(401, 'Invalid or expired token');

  const { rows } = await pool.query(USER_SQL, [payload.id]);
  const u = rows[0];
  if (!u) throw new ApiError(401, 'User no longer exists');

  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    universityId: u.admin_university_id || u.student_university_id || null,
    studentId: u.student_id || null,
    universityName: u.university_name || null,
    department: u.department || null,
    skills: u.skills || [],
  };
}

const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  req.user = await userFromToken(header.startsWith('Bearer ') ? header.slice(7) : null);
  next();
});

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'Your role is not allowed to do this'));
  }
  next();
};

module.exports = { authenticate, authorize, userFromToken };
