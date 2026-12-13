const { pool } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { wrapAll } = require('../utils/wrap');

module.exports = wrapAll({
  // Public list used by the student registration form
  async listUniversities(req, res) {
    const { rows } = await pool.query('SELECT id, name, city FROM universities ORDER BY name');
    res.json(rows);
  },

  // Admin: students of MY university only
  async list(req, res) {
    const { rows } = await pool.query(
      `SELECT s.id, u.name, u.email, s.department, s.skills, s.is_verified
       FROM students s JOIN users u ON u.id = s.user_id
       WHERE s.university_id = $1 ORDER BY u.name`,
      [req.user.universityId]
    );
    res.json(rows);
  },

  async verify(req, res) {
    const isVerified = req.body.is_verified !== false;
    const { rows } = await pool.query(
      `UPDATE students SET is_verified = $1
       WHERE id = $2 AND university_id = $3 RETURNING id, is_verified`,
      [isVerified, req.params.id, req.user.universityId]
    );
    if (!rows[0]) throw new ApiError(404, 'Student not found in your university');
    res.json(rows[0]);
  },
});
