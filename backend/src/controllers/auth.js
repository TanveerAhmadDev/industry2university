const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool, withTransaction } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { requireFields } = require('../utils/validate');
const { wrapAll } = require('../utils/wrap');
const { notify, room } = require('../realtime');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const checkCredentials = (body) => {
  requireFields(body, ['name', 'email', 'password']);
  if (String(body.password).length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters');
  }
};

const createUser = async (client, { name, email, password }, role) => {
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await client.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4) RETURNING id, name, email, role`,
    [name.trim(), email.trim().toLowerCase(), hash, role]
  );
  return rows[0];
};

const respond = (res, user) =>
  res.status(201).json({ token: signToken(user.id), user });

module.exports = wrapAll({
  async registerIndustry(req, res) {
    checkCredentials(req.body);
    requireFields(req.body, ['company_name']);
    const user = await withTransaction(async (client) => {
      const u = await createUser(client, req.body, 'industry');
      await client.query(
        `INSERT INTO industry_profiles (user_id, company_name, website, description)
         VALUES ($1, $2, $3, $4)`,
        [u.id, req.body.company_name, req.body.website || null, req.body.description || null]
      );
      return u;
    });
    respond(res, user);
  },

  // Creates the university AND its one dedicated admin
  async registerUniversity(req, res) {
    checkCredentials(req.body);
    requireFields(req.body, ['university_name']);
    const user = await withTransaction(async (client) => {
      const u = await createUser(client, req.body, 'uni_admin');
      await client.query(
        'INSERT INTO universities (name, city, admin_id) VALUES ($1, $2, $3)',
        [req.body.university_name.trim(), req.body.city || null, u.id]
      );
      return u;
    });
    respond(res, user);
  },

  // Student enrolls under a university and can take part straight away
  async registerStudent(req, res) {
    checkCredentials(req.body);
    requireFields(req.body, ['university_id']);
    const skills = Array.isArray(req.body.skills) ? req.body.skills : [];
    const user = await withTransaction(async (client) => {
      const u = await createUser(client, req.body, 'student');
      await client.query(
        `INSERT INTO students (user_id, university_id, department, skills)
         VALUES ($1, $2, $3, $4)`,
        [u.id, req.body.university_id, req.body.department || null, skills]
      );
      return u;
    });
    notify({ type: 'student', actorId: user.id, message: `${user.name} joined your university` },
      [room.uniAdmin(Number(req.body.university_id))]);
    respond(res, user);
  },

  async login(req, res) {
    requireFields(req.body, ['email', 'password']);
    const { rows } = await pool.query(
      'SELECT id, name, email, role, password_hash FROM users WHERE email = $1',
      [req.body.email.trim().toLowerCase()]
    );
    const u = rows[0];
    const ok = u && (await bcrypt.compare(req.body.password, u.password_hash));
    if (!ok) throw new ApiError(401, 'Invalid email or password');
    res.json({
      token: signToken(u.id),
      user: { id: u.id, name: u.name, email: u.email, role: u.role },
    });
  },

  async me(req, res) {
    res.json({ user: req.user });
  },
});
