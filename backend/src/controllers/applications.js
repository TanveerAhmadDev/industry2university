const { pool, withTransaction } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { requireFields, requireIdArray } = require('../utils/validate');
const { wrapAll } = require('../utils/wrap');
const { getProjectAccess } = require('../utils/access');
const { notify, room, feedRooms, participantRooms } = require('../realtime');

module.exports = wrapAll({
  // University admin applies with shortlisted students (or re-submits after changes were requested)
  async apply(req, res) {
    const studentIds = requireIdArray(req.body.student_ids, 'student_ids');
    const { project } = await getProjectAccess(req.user, req.params.id);
    if (project.status !== 'open') throw new ApiError(400, 'Project is not open');
    if (project.application_deadline && new Date(project.application_deadline) < new Date()) {
      throw new ApiError(400, 'The application deadline has passed');
    }

    // every student must be from MY university and shortlisted for this project
    const { rows: ok } = await pool.query(
      `SELECT student_id FROM student_interests
       WHERE project_id = $1 AND university_id = $2
         AND status = 'shortlisted' AND student_id = ANY($3::bigint[])`,
      [project.id, req.user.universityId, studentIds]
    );
    if (ok.length !== studentIds.length) {
      throw new ApiError(400, 'All students must be shortlisted interests from your university');
    }

    const { rows: existing } = await pool.query(
      'SELECT * FROM university_applications WHERE project_id = $1 AND university_id = $2',
      [project.id, req.user.universityId]
    );
    if (existing[0] && existing[0].status !== 'changes_requested') {
      throw new ApiError(409, 'Your university has already applied to this project');
    }

    const application = await withTransaction(async (client) => {
      let app;
      if (existing[0]) {
        ({ rows: [app] } = await client.query(
          `UPDATE university_applications
           SET note = $1, status = 'applied', review_comment = NULL
           WHERE id = $2 RETURNING *`,
          [req.body.note || null, existing[0].id]));
        await client.query('DELETE FROM application_students WHERE application_id = $1', [app.id]);
      } else {
        ({ rows: [app] } = await client.query(
          `INSERT INTO university_applications (project_id, university_id, note)
           VALUES ($1, $2, $3) RETURNING *`,
          [project.id, req.user.universityId, req.body.note || null]));
      }
      for (const sid of studentIds) {
        await client.query(
          'INSERT INTO application_students (application_id, student_id) VALUES ($1, $2)',
          [app.id, sid]);
      }
      return app;
    });
    notify({ type: 'application', projectId: project.id, actorId: req.user.id, message: `${req.user.universityName} applied to ${project.title}` },
      [room.user(project.industry_id)]);
    notify({ type: 'application', projectId: project.id, actorId: req.user.id }, [room.uniAdmin(req.user.universityId)]);
    res.status(existing[0] ? 200 : 201).json(application);
  },

  // University admin: my own application for this project (or null)
  async myApplication(req, res) {
    const { rows } = await pool.query(
      `SELECT a.*,
         COALESCE(json_agg(json_build_object(
           'id', s.id, 'name', su.name, 'department', s.department, 'skills', s.skills
         )) FILTER (WHERE s.id IS NOT NULL), '[]') AS students
       FROM university_applications a
       LEFT JOIN application_students aps ON aps.application_id = a.id
       LEFT JOIN students s ON s.id = aps.student_id
       LEFT JOIN users su ON su.id = s.user_id
       WHERE a.project_id = $1 AND a.university_id = $2
       GROUP BY a.id`,
      [req.params.id, req.user.universityId]
    );
    res.json(rows[0] || null);
  },

  // Industry: all university applications with shortlisted student profiles
  async listForProject(req, res) {
    const { relation } = await getProjectAccess(req.user, req.params.id);
    if (relation !== 'owner') throw new ApiError(403, 'Only the project owner can view applications');
    const { rows } = await pool.query(
      `SELECT a.*, un.name AS university_name,
         COALESCE(json_agg(json_build_object(
           'id', s.id, 'name', su.name, 'department', s.department, 'skills', s.skills
         )) FILTER (WHERE s.id IS NOT NULL), '[]') AS students
       FROM university_applications a
       JOIN universities un ON un.id = a.university_id
       LEFT JOIN application_students aps ON aps.application_id = a.id
       LEFT JOIN students s ON s.id = aps.student_id
       LEFT JOIN users su ON su.id = s.user_id
       WHERE a.project_id = $1
       GROUP BY a.id, un.name
       ORDER BY a.created_at`,
      [req.params.id]
    );
    res.json(rows);
  },

  // Industry: request changes or reject, with a reason
  async review(req, res) {
    const { action, comment } = req.body;
    if (!['request_changes', 'reject'].includes(action)) {
      throw new ApiError(400, 'action must be request_changes or reject');
    }
    requireFields(req.body, ['comment']);

    const { rows } = await pool.query(
      `SELECT a.*, p.industry_id, p.title, p.status AS project_status
       FROM university_applications a JOIN projects p ON p.id = a.project_id
       WHERE a.id = $1`, [req.params.id]);
    const a = rows[0];
    if (!a || a.industry_id !== req.user.id) throw new ApiError(404, 'Application not found');
    if (a.project_status !== 'open' || a.status !== 'applied') {
      throw new ApiError(400, 'Only pending applications on open projects can be reviewed');
    }
    const newStatus = action === 'reject' ? 'rejected' : 'changes_requested';
    const { rows: upd } = await pool.query(
      `UPDATE university_applications SET status = $1, review_comment = $2
       WHERE id = $3 RETURNING *`, [newStatus, comment, a.id]);
    notify({ type: 'application', projectId: a.project_id, actorId: req.user.id,
      message: action === 'reject' ? `Application not selected: ${a.title}` : `Changes requested on your application: ${a.title}` },
      [room.uniAdmin(a.university_id)]);
    notify({ type: 'application', projectId: a.project_id, actorId: req.user.id }, [room.user(req.user.id)]);
    res.json(upd[0]);
  },

  // Industry awards the project to ONE university
  async award(req, res) {
    requireFields(req.body, ['application_id']);
    const { project, relation } = await getProjectAccess(req.user, req.params.id);
    if (relation !== 'owner') throw new ApiError(403, 'Only the project owner can award');
    if (project.status !== 'open') throw new ApiError(400, 'Project is not open');

    const { rows } = await pool.query(
      'SELECT * FROM university_applications WHERE id = $1 AND project_id = $2',
      [req.body.application_id, project.id]);
    const app = rows[0];
    if (!app) throw new ApiError(404, 'Application not found for this project');
    if (app.status !== 'applied') throw new ApiError(400, 'Only a pending application can be awarded');

    const updated = await withTransaction(async (client) => {
      await client.query(
        `UPDATE university_applications SET status = 'awarded' WHERE id = $1`, [app.id]);
      await client.query(
        `UPDATE university_applications SET status = 'rejected'
         WHERE project_id = $1 AND id <> $2 AND status IN ('applied', 'changes_requested')`,
        [project.id, app.id]);
      const { rows: p } = await client.query(
        `UPDATE projects SET status = 'awarded', awarded_university_id = $1, updated_at = now()
         WHERE id = $2 RETURNING *`, [app.university_id, project.id]);
      return p[0];
    });
    notify({ type: 'project', projectId: project.id, actorId: req.user.id, message: `Your university was awarded: ${project.title}` },
      [room.uniAdmin(app.university_id)]);
    // It leaves every feed, and the other applicants' status changed
    notify({ type: 'project', projectId: project.id, actorId: req.user.id },
      async () => [...await feedRooms(project), room.user(project.industry_id)]);
    res.json(updated);
  },

  // Awarded university assigns final students (from its shortlist in the application)
  async assign(req, res) {
    const studentIds = requireIdArray(req.body.student_ids, 'student_ids');
    const { project, relation } = await getProjectAccess(req.user, req.params.id);
    if (relation !== 'university') {
      throw new ApiError(403, 'Only the awarded university can assign students');
    }
    if (!['awarded', 'assigned'].includes(project.status)) {
      throw new ApiError(400, 'Project cannot take new assignments in its current status');
    }

    const { rows: appRows } = await pool.query(
      `SELECT id FROM university_applications
       WHERE project_id = $1 AND university_id = $2 AND status = 'awarded'`,
      [project.id, req.user.universityId]);
    const applicationId = appRows[0].id;

    const { rows: listed } = await pool.query(
      `SELECT student_id FROM application_students
       WHERE application_id = $1 AND student_id = ANY($2::bigint[])`,
      [applicationId, studentIds]);
    if (listed.length !== studentIds.length) {
      throw new ApiError(400, 'Students must be on your university\'s shortlisted application');
    }

    await withTransaction(async (client) => {
      for (const sid of studentIds) {
        await client.query(
          `INSERT INTO project_assignments (project_id, application_id, student_id, assigned_by)
           VALUES ($1, $2, $3, $4) ON CONFLICT (project_id, student_id) DO NOTHING`,
          [project.id, applicationId, sid, req.user.id]);
      }
      await client.query(
        `UPDATE projects SET status = 'assigned', updated_at = now()
         WHERE id = $1 AND status = 'awarded'`, [project.id]);
    });
    notify({ type: 'project', projectId: project.id, actorId: req.user.id, message: `Team assigned: ${project.title}` },
      () => participantRooms(project));
    res.status(201).json({ message: 'Students assigned', student_ids: studentIds });
  },

  async listAssignments(req, res) {
    const { relation } = await getProjectAccess(req.user, req.params.id);
    if (!['owner', 'university', 'assignee'].includes(relation)) {
      throw new ApiError(403, 'Only project participants can view assignments');
    }
    const { rows } = await pool.query(
      `SELECT pa.id, pa.student_id, u.name, s.department, pa.assigned_at
       FROM project_assignments pa
       JOIN students s ON s.id = pa.student_id
       JOIN users u ON u.id = s.user_id
       WHERE pa.project_id = $1 ORDER BY u.name`,
      [req.params.id]);
    res.json(rows);
  },
});
