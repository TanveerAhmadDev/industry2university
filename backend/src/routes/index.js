const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const auth = require('../controllers/auth');
const students = require('../controllers/students');
const projects = require('../controllers/projects');
const interests = require('../controllers/interests');
const applications = require('../controllers/applications');
const milestones = require('../controllers/milestones');
const collab = require('../controllers/collaboration');
const files = require('../controllers/files');

const r = express.Router();

// ---------- public ----------
r.post('/auth/register/industry', auth.registerIndustry);
r.post('/auth/register/university', auth.registerUniversity);
r.post('/auth/register/student', auth.registerStudent);
r.post('/auth/login', auth.login);
r.get('/universities', students.listUniversities);
r.get('/files/:id/download', files.download);   // checks its own short-lived token

// ---------- everything below needs a valid token ----------
r.use(authenticate);
r.get('/auth/me', auth.me);

// University admin: manage own students
r.get('/students', authorize('uni_admin'), students.list);

// Projects
r.post('/projects', authorize('industry'), projects.create);
r.get('/projects', projects.list);
r.get('/projects/:id', projects.getOne);
r.patch('/projects/:id/cancel', authorize('industry'), projects.cancel);
r.patch('/projects/:id/accept', authorize('industry'), projects.accept);

// Student interest -> admin shortlist
r.post('/projects/:id/interest', authorize('student'), interests.create);
r.get('/interests/mine', authorize('student'), interests.mine);
r.get('/projects/:id/interests', authorize('uni_admin'), interests.listForProject);
r.patch('/interests/:id/status', authorize('uni_admin'), interests.updateStatus);

// University application -> industry review -> award -> assign
r.post('/projects/:id/apply', authorize('uni_admin'), applications.apply);
r.get('/projects/:id/applications', authorize('industry'), applications.listForProject);
r.get('/projects/:id/my-application', authorize('uni_admin'), applications.myApplication);
r.patch('/applications/:id/review', authorize('industry'), applications.review);
r.post('/projects/:id/award', authorize('industry'), applications.award);
r.post('/projects/:id/assign', authorize('uni_admin'), applications.assign);
r.get('/projects/:id/assignments', applications.listAssignments);

// Milestones: the university team's own plan, not shown to industry
r.get('/projects/:id/milestones', milestones.list);
r.post('/projects/:id/milestones', authorize('uni_admin', 'student'), milestones.create);
r.patch('/milestones/:id', authorize('uni_admin', 'student'), milestones.update);

// Comments & files
r.get('/projects/:id/comments', collab.listComments);
r.post('/projects/:id/comments', collab.addComment);
r.get('/projects/:id/files', files.list);
r.post('/projects/:id/files', files.addLink);
r.post('/projects/:id/files/upload', express.raw({ type: () => true, limit: files.MAX_BYTES }), files.upload);
r.get('/files/:id/link', files.downloadLink);

module.exports = r;
