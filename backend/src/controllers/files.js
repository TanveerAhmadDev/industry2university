const path = require('path');
const jwt = require('jsonwebtoken');
const { pool, withTransaction } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { requireFields } = require('../utils/validate');
const { wrapAll } = require('../utils/wrap');
const { getProjectAccess } = require('../utils/access');
const { notify, feedRooms, participantRooms } = require('../realtime');

// Vercel rejects request bodies above 4.5 MB, so uploads stay under that everywhere
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_UPLOADS_PER_PROJECT = 20;
const ALLOWED = new Set([
  '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.csv', '.txt', '.md',
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.zip',
]);

const COLUMNS = 'f.id, f.project_id, f.file_name, f.file_url, f.size_bytes, f.is_brief, f.created_at';

/**
 * Brief attachments belong to the problem and are added by the company.
 * Everything else is shared between the project's participants.
 */
async function writeAccess(req, isBrief) {
  const { project, relation } = await getProjectAccess(req.user, req.params.id);
  if (isBrief ? relation !== 'owner' : relation === 'viewer') {
    throw new ApiError(403, isBrief ? 'Only the project owner can attach files to the problem' : 'Only project participants can do this');
  }
  if (project.status === 'cancelled') throw new ApiError(400, 'This problem was cancelled');
  return project;
}

function announce(project, req, file) {
  const event = { type: 'file', projectId: project.id, actorId: req.user.id };
  // While a problem is being posted its attachments arrive one by one; don't toast each
  const message = file.is_brief ? undefined : `${req.user.name} shared ${file.file_name}`;
  notify({ ...event, message }, () => participantRooms(project));
  if (file.is_brief && project.status === 'open') notify(event, () => feedRooms(project));
}

module.exports = {
  MAX_BYTES,
  ...wrapAll({
    // Anyone who can see the problem gets its attachments; participants get everything
    async list(req, res) {
      const { relation } = await getProjectAccess(req.user, req.params.id);
      const { rows } = await pool.query(
        `SELECT ${COLUMNS}, u.name AS uploaded_by_name
         FROM project_files f JOIN users u ON u.id = f.uploaded_by
         WHERE f.project_id = $1 AND (f.is_brief OR $2)
         ORDER BY f.created_at DESC, f.id DESC`, [req.params.id, relation !== 'viewer']);
      res.json(rows);
    },

    async addLink(req, res) {
      requireFields(req.body, ['file_name', 'file_url']);
      const { file_name: name, file_url: url } = req.body;
      // Rendered as a link, so javascript: and data: URLs must never be stored
      if (!/^https?:\/\/\S+$/i.test(String(url))) {
        throw new ApiError(400, 'Links must start with http:// or https://');
      }
      const isBrief = req.body.is_brief === true;
      const project = await writeAccess(req, isBrief);
      const { rows } = await pool.query(
        `INSERT INTO project_files AS f (project_id, milestone_id, uploaded_by, file_name, file_url, is_brief)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${COLUMNS}`,
        [project.id, req.body.milestone_id || null, req.user.id, String(name).slice(0, 255), url, isBrief]);
      announce(project, req, rows[0]);
      res.status(201).json(rows[0]);
    },

    // Raw file bytes in the body; ?name= is the file name, ?brief=1 attaches it to the problem
    async upload(req, res) {
      const name = path.basename(String(req.query.name || '').replace(/\\/g, '/')).trim().slice(-255);
      if (!name) throw new ApiError(400, 'The file needs a name');
      if (!ALLOWED.has(path.extname(name).toLowerCase())) {
        throw new ApiError(400, 'Only documents, images, spreadsheets, presentations and zip files can be uploaded');
      }
      if (!Buffer.isBuffer(req.body) || !req.body.length) throw new ApiError(400, 'The file is empty');
      const isBrief = req.query.brief === '1';
      const project = await writeAccess(req, isBrief);

      const file = await withTransaction(async (client) => {
        // Lock the project so parallel uploads can't slip past the limit
        await client.query('SELECT 1 FROM projects WHERE id = $1 FOR UPDATE', [project.id]);
        const { rows: [{ n }] } = await client.query(
          'SELECT COUNT(*) AS n FROM project_files WHERE project_id = $1 AND size_bytes IS NOT NULL', [project.id]);
        if (n >= MAX_UPLOADS_PER_PROJECT) {
          throw new ApiError(400, `A project can hold ${MAX_UPLOADS_PER_PROJECT} uploaded files. Share a link instead.`);
        }
        const { rows } = await client.query(
          `INSERT INTO project_files AS f (project_id, uploaded_by, file_name, size_bytes, is_brief)
           VALUES ($1, $2, $3, $4, $5) RETURNING ${COLUMNS}`,
          [project.id, req.user.id, name, req.body.length, isBrief]);
        await client.query('INSERT INTO project_file_data (file_id, data) VALUES ($1, $2)', [rows[0].id, req.body]);
        return rows[0];
      });
      announce(project, req, file);
      res.status(201).json(file);
    },

    // Browsers and phones open downloads without our auth header, so hand out a
    // link that works for this one file for five minutes
    async downloadLink(req, res) {
      const { rows } = await pool.query(
        'SELECT id, project_id, is_brief FROM project_files WHERE id = $1 AND size_bytes IS NOT NULL', [req.params.id]);
      const f = rows[0];
      if (!f) throw new ApiError(404, 'File not found');
      const { relation } = await getProjectAccess(req.user, f.project_id);
      if (relation === 'viewer' && !f.is_brief) throw new ApiError(404, 'File not found');
      const token = jwt.sign({ purpose: 'download', fileId: f.id }, process.env.JWT_SECRET, { expiresIn: '5m' });
      res.json({ path: `/files/${f.id}/download?token=${token}` });
    },

    async download(req, res) {
      let payload;
      try { payload = jwt.verify(String(req.query.token || ''), process.env.JWT_SECRET); } catch { /* handled below */ }
      if (payload?.purpose !== 'download' || String(payload.fileId) !== req.params.id) {
        throw new ApiError(401, 'This download link has expired. Open the file again from the project.');
      }
      const { rows } = await pool.query(
        `SELECT f.file_name, d.data FROM project_files f JOIN project_file_data d ON d.file_id = f.id
         WHERE f.id = $1`, [payload.fileId]);
      if (!rows[0]) throw new ApiError(404, 'File not found');
      // Always a download, never rendered: uploaded content must not run on our origin
      res.attachment(rows[0].file_name);
      res.set({ 'Content-Type': 'application/octet-stream', 'Cache-Control': 'private, no-store' });
      res.send(rows[0].data);
    },
  }),
};
