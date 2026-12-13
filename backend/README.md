# Industry <-> University <-> Student API

Express + PostgreSQL + JWT.

## Setup
```bash
npm install
cp .env.example .env        # fill DATABASE_URL and JWT_SECRET
createdb industry_uni
npm run db:init             # loads db/schema.sql
npm run dev
npm run seed:demo          # optional: demo companies, universities, students and a project in progress
```

## Folder structure
```
src/
  config/db.js            pg pool + withTransaction helper
  middleware/             auth (authenticate, authorize), errorHandler
  utils/access.js         how a user relates to a project (owner / university / assignee / viewer)
  controllers/            auth, students, projects, interests, applications, milestones, collaboration
  routes/index.js         all routes, role guards
  app.js, server.js
db/schema.sql
```

## Endpoints (all under /api, JWT in `Authorization: Bearer <token>`)

| Step | Method + path | Role |
|---|---|---|
| Register | POST /auth/register/industry, /university, /student | public |
| Login / me | POST /auth/login, GET /auth/me | any |
| Universities list | GET /universities | public |
| Verify student | GET /students, PATCH /students/:id/verify | uni_admin |
| Post problem | POST /projects | industry |
| Feed / my projects | GET /projects?scope=feed\|assigned\|awarded | by role |
| Show interest | POST /projects/:id/interest, GET /interests/mine | student |
| Shortlist | GET /projects/:id/interests, PATCH /interests/:id/status | uni_admin |
| University applies | POST /projects/:id/apply `{note, student_ids}` | uni_admin |
| My application | GET /projects/:id/my-application | uni_admin |
| Review applications | GET /projects/:id/applications, PATCH /applications/:id/review `{action, comment}` | industry |
| Award | POST /projects/:id/award `{application_id}` | industry |
| Assign students | POST /projects/:id/assign `{student_ids}`, GET /projects/:id/assignments | uni_admin |
| Milestones + progress | GET/POST /projects/:id/milestones, PATCH /milestones/:id | participants |
| Accept final work | PATCH /projects/:id/accept | industry |
| Comments / files | GET/POST /projects/:id/comments, /files | participants |
