const { pool } = require('../config/db');
const { requireFields } = require('../utils/validate');
const { wrapAll } = require('../utils/wrap');
const { getParticipantAccess } = require('../utils/access');

module.exports = wrapAll({
  async listComments(req, res) {
    await getParticipantAccess(req.user, req.params.id);
    const { rows } = await pool.query(
      `SELECT c.id, c.body, c.created_at, u.id AS user_id, u.name, u.role
       FROM project_comments c JOIN users u ON u.id = c.user_id
       WHERE c.project_id = $1 ORDER BY c.created_at`, [req.params.id]);
    res.json(rows);
  },

  async addComment(req, res) {
    requireFields(req.body, ['body']);
    await getParticipantAccess(req.user, req.params.id);
    const { rows } = await pool.query(
      `INSERT INTO project_comments (project_id, user_id, body)
       VALUES ($1, $2, $3) RETURNING *`,
      [req.params.id, req.user.id, req.body.body]);
    res.status(201).json(rows[0]);
  },

  async listFiles(req, res) {
    await getParticipantAccess(req.user, req.params.id);
    const { rows } = await pool.query(
      `SELECT f.*, u.name AS uploaded_by_name
       FROM project_files f JOIN users u ON u.id = f.uploaded_by
       WHERE f.project_id = $1 ORDER BY f.created_at DESC`, [req.params.id]);
    res.json(rows);
  },

  // Stores file metadata/URL. Plug in multer + S3/Cloudinary later and pass the resulting URL here.
  async addFile(req, res) {
    requireFields(req.body, ['file_name', 'file_url']);
    await getParticipantAccess(req.user, req.params.id);
    const { rows } = await pool.query(
      `INSERT INTO project_files (project_id, milestone_id, uploaded_by, file_name, file_url)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.params.id, req.body.milestone_id || null, req.user.id,
       req.body.file_name, req.body.file_url]);
    res.status(201).json(rows[0]);
  },
});
