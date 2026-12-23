const { pool } = require('../config/db');
const { requireFields } = require('../utils/validate');
const { wrapAll } = require('../utils/wrap');
const { getParticipantAccess } = require('../utils/access');
const { notify, participantRooms } = require('../realtime');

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
    const { project } = await getParticipantAccess(req.user, req.params.id);
    const { rows } = await pool.query(
      `INSERT INTO project_comments (project_id, user_id, body)
       VALUES ($1, $2, $3) RETURNING *`,
      [req.params.id, req.user.id, req.body.body]);
    notify({ type: 'comment', projectId: project.id, actorId: req.user.id, message: `${req.user.name} commented on ${project.title}` },
      () => participantRooms(project));
    res.status(201).json(rows[0]);
  },
});
