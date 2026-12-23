const { pool, withTransaction } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { requireFields } = require('../utils/validate');
const { wrapAll } = require('../utils/wrap');
const { getProjectAccess } = require('../utils/access');
const { notify, feedRooms, participantRooms, room } = require('../realtime');

const SELECT = `
  SELECT p.*, pp.total_milestones, pp.completed_milestones, pp.progress_percent,
         iu.name AS industry_name, ip.company_name
  FROM projects p
  JOIN project_progress pp ON pp.project_id = p.id
  JOIN users iu ON iu.id = p.industry_id
  LEFT JOIN industry_profiles ip ON ip.user_id = p.industry_id`;

// $1 must be the university id
const VISIBLE_TO_UNI = `(p.visibility = 'all_universities' OR EXISTS (
  SELECT 1 FROM project_invites i WHERE i.project_id = p.id AND i.university_id = $1))`;

module.exports = wrapAll({
  async create(req, res) {
    requireFields(req.body, ['title', 'description']);
    const b = req.body;
    const visibility = b.visibility || 'all_universities';
    if (!['all_universities', 'invited_only'].includes(visibility)) {
      throw new ApiError(400, 'visibility must be all_universities or invited_only');
    }
    const invites = Array.isArray(b.invited_university_ids) ? b.invited_university_ids : [];
    if (visibility === 'invited_only' && invites.length === 0) {
      throw new ApiError(400, 'invited_university_ids is required for invited_only projects');
    }
    if (
      b.interest_deadline && b.application_deadline &&
      new Date(b.interest_deadline) > new Date(b.application_deadline)
    ) {
      throw new ApiError(400, 'interest_deadline must be before application_deadline');
    }

    const project = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO projects
           (industry_id, title, description, skills_required, budget, deadline,
            interest_deadline, application_deadline, visibility)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [
          req.user.id, b.title, b.description,
          Array.isArray(b.skills_required) ? b.skills_required : [],
          b.budget ?? null, b.deadline ?? null,
          b.interest_deadline ?? null, b.application_deadline ?? null, visibility,
        ]
      );
      for (const uniId of [...new Set(invites)]) {
        await client.query(
          'INSERT INTO project_invites (project_id, university_id) VALUES ($1, $2)',
          [rows[0].id, uniId]
        );
      }
      return rows[0];
    });
    notify({ type: 'project', projectId: project.id, actorId: req.user.id, message: `New problem posted: ${project.title}` },
      () => feedRooms(project));
    notify({ type: 'project', projectId: project.id, actorId: req.user.id }, [room.user(project.industry_id)]);
    res.status(201).json(project);
  },

  // Role-based listing
  async list(req, res) {
    const { role, id, universityId, studentId } = req.user;
    const scope = req.query.scope;
    let rows;

    if (role === 'industry') {
      ({ rows } = await pool.query(
        `${SELECT} WHERE p.industry_id = $1 ORDER BY p.created_at DESC`, [id]));
    } else if (role === 'uni_admin') {
      const sql = scope === 'awarded'
        ? `${SELECT} WHERE p.awarded_university_id = $1 ORDER BY p.created_at DESC`
        : `${SELECT} WHERE p.status = 'open' AND ${VISIBLE_TO_UNI} ORDER BY p.created_at DESC`;
      ({ rows } = await pool.query(sql, [universityId]));
    } else {
      if (scope === 'assigned') {
        ({ rows } = await pool.query(
          `${SELECT}
           WHERE EXISTS (SELECT 1 FROM project_assignments a
                         WHERE a.project_id = p.id AND a.student_id = $1)
           ORDER BY p.created_at DESC`, [studentId]));
      } else {
        ({ rows } = await pool.query(
          `SELECT p.*, pp.total_milestones, pp.completed_milestones, pp.progress_percent,
                  iu.name AS industry_name, ip.company_name,
                  EXISTS (SELECT 1 FROM student_interests si
                          WHERE si.project_id = p.id AND si.student_id = $2) AS interest_shown
           FROM projects p
           JOIN project_progress pp ON pp.project_id = p.id
           JOIN users iu ON iu.id = p.industry_id
           LEFT JOIN industry_profiles ip ON ip.user_id = p.industry_id
           WHERE p.status = 'open' AND ${VISIBLE_TO_UNI}
           ORDER BY p.created_at DESC`,
          [universityId, studentId]));
      }
    }
    res.json(rows);
  },

  async getOne(req, res) {
    const { relation } = await getProjectAccess(req.user, req.params.id);
    const { rows } = await pool.query(`${SELECT} WHERE p.id = $1`, [req.params.id]);
    res.json({ ...rows[0], relation });
  },

  async cancel(req, res) {
    const { project, relation } = await getProjectAccess(req.user, req.params.id);
    if (relation !== 'owner') throw new ApiError(403, 'Only the project owner can cancel');
    if (['completed', 'cancelled'].includes(project.status)) {
      throw new ApiError(400, `Project is already ${project.status}`);
    }
    const { rows } = await pool.query(
      `UPDATE projects SET status = 'cancelled', updated_at = now()
       WHERE id = $1 RETURNING *`, [project.id]);
    // Participants get the message; everyone else just sees it leave their feed
    notify({ type: 'project', projectId: project.id, actorId: req.user.id, message: `Problem cancelled: ${project.title}` },
      () => participantRooms(project));
    if (project.status === 'open') {
      notify({ type: 'project', projectId: project.id, actorId: req.user.id }, () => feedRooms(project));
    }
    res.json(rows[0]);
  },

  // Industry accepts the final work. Milestones are the team's own planning tool,
  // so they do not gate acceptance.
  async accept(req, res) {
    const { project, relation } = await getProjectAccess(req.user, req.params.id);
    if (relation !== 'owner') throw new ApiError(403, 'Only the project owner can accept');
    if (!['assigned', 'in_progress'].includes(project.status)) {
      throw new ApiError(400, 'Work can be accepted once the university has assigned its team');
    }
    const { rows } = await pool.query(
      `UPDATE projects SET status = 'completed', updated_at = now()
       WHERE id = $1 RETURNING *`, [project.id]);
    notify({ type: 'project', projectId: project.id, actorId: req.user.id, message: `Final work accepted: ${project.title}` },
      () => participantRooms(project));
    res.json(rows[0]);
  },
});
