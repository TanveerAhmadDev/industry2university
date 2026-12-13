const { pool } = require('../config/db');
const ApiError = require('./ApiError');

async function loadProject(id) {
  const { rows } = await pool.query('SELECT * FROM projects WHERE id = $1', [id]);
  if (!rows[0]) throw new ApiError(404, 'Project not found');
  return rows[0];
}

async function isVisibleToUniversity(project, universityId) {
  if (project.visibility === 'all_universities') return true;
  const { rowCount } = await pool.query(
    'SELECT 1 FROM project_invites WHERE project_id = $1 AND university_id = $2',
    [project.id, universityId]
  );
  return rowCount > 0;
}

/**
 * Works out how the current user relates to a project:
 *  owner     - the industry user who posted it
 *  university- admin of the awarded university
 *  assignee  - student assigned to it
 *  viewer    - can see it (feed / applied) but is not a participant
 * Throws 403 if the user has no relation at all.
 */
async function getProjectAccess(user, projectId) {
  const project = await loadProject(projectId);
  let relation = null;

  if (user.role === 'industry') {
    if (project.industry_id === user.id) relation = 'owner';
  } else if (user.role === 'uni_admin') {
    if (project.awarded_university_id === user.universityId) {
      relation = 'university';
    } else if (
      project.status === 'open' &&
      (await isVisibleToUniversity(project, user.universityId))
    ) {
      relation = 'viewer';
    } else {
      const { rowCount } = await pool.query(
        'SELECT 1 FROM university_applications WHERE project_id = $1 AND university_id = $2',
        [project.id, user.universityId]
      );
      if (rowCount) relation = 'viewer';
    }
  } else if (user.role === 'student') {
    const { rowCount } = await pool.query(
      'SELECT 1 FROM project_assignments WHERE project_id = $1 AND student_id = $2',
      [project.id, user.studentId]
    );
    if (rowCount) {
      relation = 'assignee';
    } else if (
      project.status === 'open' &&
      (await isVisibleToUniversity(project, user.universityId))
    ) {
      relation = 'viewer';
    }
  }

  if (!relation) throw new ApiError(403, 'You do not have access to this project');
  return { project, relation };
}

const PARTICIPANTS = ['owner', 'university', 'assignee'];

async function getParticipantAccess(user, projectId) {
  const access = await getProjectAccess(user, projectId);
  if (!PARTICIPANTS.includes(access.relation)) {
    throw new ApiError(403, 'Only project participants can do this');
  }
  return access;
}

module.exports = { loadProject, getProjectAccess, getParticipantAccess };
