# Industry <-> University <-> Student API

Express + PostgreSQL + JWT.

## Setup
```bash
npm install
cp .env.example .env        # fill DATABASE_URL and JWT_SECRET
createdb industry_uni
npm run db:init             # loads db/schema.sql
npm run dev
# existing database? add file attachments:
# npm run db:migrate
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
  realtime.js             Socket.IO: who is told about which change
  app.js, server.js
db/schema.sql
```

## Endpoints (all under /api, JWT in `Authorization: Bearer <token>`)

| Step | Method + path | Role |
|---|---|---|
| Register | POST /auth/register/industry, /university, /student | public |
| Login / me | POST /auth/login, GET /auth/me | any |
| Universities list | GET /universities | public |
| List students | GET /students | uni_admin |
| Post problem | POST /projects | industry |
| Feed / my projects | GET /projects?scope=feed\|assigned\|awarded | by role |
| Show interest | POST /projects/:id/interest, GET /interests/mine | student |
| Shortlist | GET /projects/:id/interests, PATCH /interests/:id/status | uni_admin |
| University applies | POST /projects/:id/apply `{note, student_ids}` | uni_admin |
| My application | GET /projects/:id/my-application | uni_admin |
| Review applications | GET /projects/:id/applications, PATCH /applications/:id/review `{action, comment}` | industry |
| Award | POST /projects/:id/award `{application_id}` | industry |
| Assign students | POST /projects/:id/assign `{student_ids}`, GET /projects/:id/assignments | uni_admin |
| Milestones + progress | GET/POST /projects/:id/milestones, PATCH /milestones/:id | awarded uni_admin, assigned students |
| Accept final work | PATCH /projects/:id/accept | industry |
| Comments | GET/POST /projects/:id/comments | participants |
| Files and links | GET/POST /projects/:id/files, POST /projects/:id/files/upload?name=&brief=1 (raw bytes, 4 MB) | participants; brief files: anyone who can see the problem |
| Download | GET /files/:id/link, then the returned path (valid 5 minutes) | same as above |

## Live updates
Socket.IO runs on the same port when started with `npm start` / `npm run dev`. The client connects with
`auth: { token }` and gets `change` events (`type`, `projectId`, `message`), then refetches over REST.
Vercel functions can't hold these connections, so there the clients refetch every 15 seconds instead.

## Deploying
Always-on server with live updates: see [DEPLOY-AWS.md](DEPLOY-AWS.md).
