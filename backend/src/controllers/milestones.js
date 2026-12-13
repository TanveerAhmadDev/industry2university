const { pool, withTransaction } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { requireFields } = require('../utils/validate');
const { wrapAll } = require('../utils/wrap');
const { getParticipantAccess, getProjectAccess } = require('../utils/access');

const STATUSES = ['pending', 'in_progress', 'completed'];
const WORKERS = ['university', 'assignee'];   // who may edit milestones

module.exports = wrapAll({
  // Visible to industry, university admin and assigned students
  async list(req, res) {
    await getParticipantAccess(req.user, req.params.id);
    const [{ rows: progress }, { rows: milestones }] = await Promise.all([
      pool.query('SELECT * FROM project_progress WHERE project_id = $1', [req.params.id]),
      pool.query('SELECT * FROM milestones WHERE project_id = $1 ORDER BY position, id',
        [req.params.id]),
    ]);
    res.json({ progress: progress[0], milestones });
  },

  async create(req, res) {
    requireFields(req.body, ['title']);
    const { project, relation } = await getProjectAccess(req.user, req.params.id);
    if (!WORKERS.includes(relation)) {
      throw new ApiError(403, 'Only the awarded university or assigned students can add milestones');
    }
    if (!['assigned', 'in_progress'].includes(project.status)) {
      throw new ApiError(400, 'Milestones can be added once students are assigned');
    }
    const { rows } = await pool.query(
      `INSERT INTO milestones (project_id, title, description, due_date, position)
       VALUES ($1, $2, $3, $4,
         COALESCE((SELECT MAX(position) FROM milestones WHERE project_id = $1), 0) + 1)
       RETURNING *`,
      [project.id, req.body.title, req.body.description || null, req.body.due_date || null]
    );
    res.status(201).json(rows[0]);
  },

  async update(req, res) {
    const { rows: found } = await pool.query('SELECT * FROM milestones WHERE id = $1', [req.params.id]);
    const m = found[0];
    if (!m) throw new ApiError(404, 'Milestone not found');

    const { project, relation } = await getProjectAccess(req.user, m.project_id);
    if (!WORKERS.includes(relation)) {
      throw new ApiError(403, 'Only the awarded university or assigned students can update milestones');
    }
    if (!['assigned', 'in_progress'].includes(project.status)) {
      throw new ApiError(400, 'Project is not active');
    }
    const { status, title, description, due_date } = req.body;
    if (status !== undefined && !STATUSES.includes(status)) {
      throw new ApiError(400, `status must be one of: ${STATUSES.join(', ')}`);
    }

    const updated = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `UPDATE milestones SET
           title        = COALESCE($1, title),
           description  = COALESCE($2, description),
           due_date     = COALESCE($3::date, due_date),
           status       = COALESCE($4::milestone_status, status),
           completed_by = CASE WHEN $4::milestone_status = 'completed' THEN $5::bigint
                               WHEN $4::milestone_status IS NOT NULL THEN NULL
                               ELSE completed_by END,
           completed_at = CASE WHEN $4::milestone_status = 'completed' THEN now()
                               WHEN $4::milestone_status IS NOT NULL THEN NULL
                               ELSE completed_at END
         WHERE id = $6 RETURNING *`,
        [title ?? null, description ?? null, due_date ?? null, status ?? null, req.user.id, m.id]
      );
      if (status && status !== 'pending') {
        await client.query(
          `UPDATE projects SET status = 'in_progress', updated_at = now()
           WHERE id = $1 AND status = 'assigned'`, [project.id]);
      }
      return rows[0];
    });
    res.json(updated);
  },
});
