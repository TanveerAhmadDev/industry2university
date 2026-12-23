/**
 * Live updates over Socket.IO.
 *
 * Events carry only ids and a short message, never project data: clients refetch
 * through the REST API, which applies the normal access rules. On serverless hosts
 * (api/index.js on Vercel) init() is never called, notify() does nothing and
 * clients fall back to polling.
 */
const { Server } = require('socket.io');
const { pool } = require('./config/db');
const { userFromToken } = require('./middleware/auth');

let io = null;

const room = {
  user: (id) => `user:${id}`,
  uniAdmin: (id) => `uni-admin:${id}`,
  uni: (id) => `uni:${id}`,           // admin and students of one university
  allUnis: 'all-universities',
};

function init(httpServer, origins) {
  io = new Server(httpServer, { cors: { origin: origins } });
  io.use(async (socket, next) => {
    try {
      socket.data.user = await userFromToken(socket.handshake.auth?.token);
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });
  io.on('connection', (socket) => {
    const u = socket.data.user;
    socket.join(room.user(u.id));
    if (u.universityId) {
      socket.join([room.uni(u.universityId), room.allUnis]);
      if (u.role === 'uni_admin') socket.join(room.uniAdmin(u.universityId));
    }
  });
  return io;
}

/** Rooms of everyone who can see an open problem in their feed. */
async function feedRooms(project) {
  if (project.visibility === 'all_universities') return [room.allUnis];
  const { rows } = await pool.query(
    'SELECT university_id FROM project_invites WHERE project_id = $1', [project.id]);
  return rows.map((r) => room.uni(r.university_id));
}

/** Rooms of the people working on a project: company, awarded university, assigned students. */
async function participantRooms(project, { owner = true } = {}) {
  const { rows } = await pool.query(
    `SELECT s.user_id FROM project_assignments a JOIN students s ON s.id = a.student_id
     WHERE a.project_id = $1`, [project.id]);
  return [
    ...(owner ? [room.user(project.industry_id)] : []),
    ...(project.awarded_university_id ? [room.uniAdmin(project.awarded_university_id)] : []),
    ...rows.map((r) => room.user(r.user_id)),
  ];
}

/**
 * rooms may be an array or a function returning one (possibly async).
 * Never throws: a failed notification must not fail the request that caused it.
 */
async function notify(event, rooms) {
  if (!io) return;
  try {
    const list = typeof rooms === 'function' ? await rooms() : rooms;
    if (list.length) io.to(list).emit('change', event);
  } catch (err) {
    console.error('Live update failed:', err.message);
  }
}

module.exports = { init, notify, room, feedRooms, participantRooms };
