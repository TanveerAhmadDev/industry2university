const { pool } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { wrapAll } = require('../utils/wrap');
const { getProjectAccess } = require('../utils/access');
const { notify, room } = require('../realtime');

module.exports = wrapAll({
  // Student shows interest -> goes to their own university admin only
  async create(req, res) {
    const { project } = await getProjectAccess(req.user, req.params.id);
    if (project.status !== 'open') throw new ApiError(400, 'Project is not open');
    if (project.interest_deadline && new Date(project.interest_deadline) < new Date()) {
      throw new ApiError(400, 'The interest deadline has passed');
    }
    const { rows } = await pool.query(
      `INSERT INTO student_interests (project_id, student_id, university_id, message)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [project.id, req.user.studentId, req.user.universityId, req.body.message || null]
    );
    // Interest is private to the student's own university: the company is not told
    notify({ type: 'interest', projectId: project.id, actorId: req.user.id, message: `${req.user.name} is interested in ${project.title}` },
      [room.uniAdmin(req.user.universityId)]);
    notify({ type: 'interest', projectId: project.id, actorId: req.user.id }, [room.user(req.user.id)]);
    res.status(201).json(rows[0]);
  },

  async mine(req, res) {
    const { rows } = await pool.query(
      `SELECT si.*, p.title, p.status AS project_status
       FROM student_interests si JOIN projects p ON p.id = si.project_id
       WHERE si.student_id = $1 ORDER BY si.created_at DESC`,
      [req.user.studentId]
    );
    res.json(rows);
  },

  // Admin: interests from MY university for this project
  async listForProject(req, res) {
    await getProjectAccess(req.user, req.params.id);
    const { rows } = await pool.query(
      `SELECT si.id, si.status, si.message, si.created_at,
              s.id AS student_id, u.name, u.email, s.department, s.skills
       FROM student_interests si
       JOIN students s ON s.id = si.student_id
       JOIN users u ON u.id = s.user_id
       WHERE si.project_id = $1 AND si.university_id = $2
       ORDER BY si.created_at`,
      [req.params.id, req.user.universityId]
    );
    res.json(rows);
  },

  async updateStatus(req, res) {
    const { status } = req.body;
    if (!['pending', 'shortlisted', 'rejected'].includes(status)) {
      throw new ApiError(400, 'status must be pending, shortlisted or rejected');
    }
    const { rows } = await pool.query(
      `UPDATE student_interests si SET status = $1
       FROM projects p
       WHERE si.id = $2 AND si.university_id = $3
         AND p.id = si.project_id AND p.status = 'open'
       RETURNING si.*, p.title, (SELECT user_id FROM students WHERE id = si.student_id) AS student_user_id`,
      [status, req.params.id, req.user.universityId]
    );
    if (!rows[0]) throw new ApiError(404, 'Interest not found, or project is no longer open');
    const { title, student_user_id: studentUserId, ...interest } = rows[0];
    const text = { shortlisted: `You’re shortlisted for ${title}`, rejected: `You were not selected for ${title}` }[status];
    notify({ type: 'interest', projectId: interest.project_id, actorId: req.user.id, message: text }, [room.user(studentUserId)]);
    notify({ type: 'interest', projectId: interest.project_id, actorId: req.user.id }, [room.uniAdmin(req.user.universityId)]);
    res.json(interest);
  },
});
