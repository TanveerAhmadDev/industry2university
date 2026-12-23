-- =====================================================
-- Industry <-> University <-> Student project platform
-- PostgreSQL schema
-- =====================================================

-- ---------- ENUM TYPES ----------
CREATE TYPE user_role AS ENUM ('industry', 'uni_admin', 'student');

CREATE TYPE project_status AS ENUM (
  'open',          -- posted by industry, visible in feed
  'awarded',       -- industry chose a university
  'assigned',      -- university assigned students
  'in_progress',   -- first milestone started
  'completed',     -- accepted by industry
  'cancelled'
);

CREATE TYPE project_visibility AS ENUM ('all_universities', 'invited_only');

CREATE TYPE interest_status AS ENUM ('pending', 'shortlisted', 'rejected');

CREATE TYPE application_status AS ENUM (
  'applied', 'changes_requested', 'awarded', 'rejected'
);

CREATE TYPE milestone_status AS ENUM ('pending', 'in_progress', 'completed');

-- ---------- USERS ----------
CREATE TABLE users (
  id             BIGSERIAL PRIMARY KEY,
  name           VARCHAR(120) NOT NULL,
  email          VARCHAR(255) NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  role           user_role NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Extra profile for industry users
CREATE TABLE industry_profiles (
  user_id       BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  company_name  VARCHAR(200) NOT NULL,
  website       VARCHAR(255),
  description   TEXT
);

-- ---------- UNIVERSITIES (one dedicated admin each) ----------
CREATE TABLE universities (
  id          BIGSERIAL PRIMARY KEY,
  name        VARCHAR(200) NOT NULL UNIQUE,
  city        VARCHAR(100),
  admin_id    BIGINT NOT NULL UNIQUE REFERENCES users(id),  -- UNIQUE = one admin per university
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- STUDENTS (enrolled under one university) ----------
CREATE TABLE students (
  id             BIGSERIAL PRIMARY KEY,
  user_id        BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  university_id  BIGINT NOT NULL REFERENCES universities(id),
  department     VARCHAR(120),
  skills         TEXT[] NOT NULL DEFAULT '{}',
  UNIQUE (id, university_id)                      -- used by composite FK below
);
CREATE INDEX idx_students_university ON students(university_id);

-- ---------- PROJECTS ----------
CREATE TABLE projects (
  id                     BIGSERIAL PRIMARY KEY,
  industry_id            BIGINT NOT NULL REFERENCES users(id),
  title                  VARCHAR(250) NOT NULL,
  description            TEXT NOT NULL,
  skills_required        TEXT[] NOT NULL DEFAULT '{}',
  budget                 NUMERIC(12,2),
  deadline               DATE,
  interest_deadline      TIMESTAMPTZ,   -- students must show interest before this
  application_deadline   TIMESTAMPTZ,   -- universities must apply before this
  visibility             project_visibility NOT NULL DEFAULT 'all_universities',
  status                 project_status NOT NULL DEFAULT 'open',
  awarded_university_id  BIGINT REFERENCES universities(id),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_projects_status   ON projects(status);
CREATE INDEX idx_projects_industry ON projects(industry_id);

-- Used when visibility = 'invited_only'
CREATE TABLE project_invites (
  project_id     BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  university_id  BIGINT NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
  PRIMARY KEY (project_id, university_id)
);

-- ---------- STUDENT INTEREST (goes to the student's own university admin) ----------
CREATE TABLE student_interests (
  id             BIGSERIAL PRIMARY KEY,
  project_id     BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  student_id     BIGINT NOT NULL,
  university_id  BIGINT NOT NULL,
  message        TEXT,
  status         interest_status NOT NULL DEFAULT 'pending',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, student_id),   -- one interest per student per project
  -- guarantees university_id really is the student's university
  FOREIGN KEY (student_id, university_id) REFERENCES students(id, university_id)
);
CREATE INDEX idx_interests_uni_project ON student_interests(university_id, project_id);

-- ---------- UNIVERSITY APPLICATION (one per university per project) ----------
CREATE TABLE university_applications (
  id               BIGSERIAL PRIMARY KEY,
  project_id       BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  university_id    BIGINT NOT NULL REFERENCES universities(id),
  note             TEXT,
  status           application_status NOT NULL DEFAULT 'applied',
  review_comment   TEXT,   -- rejection reason / requested changes from industry
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, university_id),
  UNIQUE (id, project_id)
);

-- Only one awarded application per project
CREATE UNIQUE INDEX uq_one_awarded_per_project
  ON university_applications(project_id) WHERE status = 'awarded';

-- Shortlisted students listed inside an application
CREATE TABLE application_students (
  application_id  BIGINT NOT NULL REFERENCES university_applications(id) ON DELETE CASCADE,
  student_id      BIGINT NOT NULL REFERENCES students(id),
  PRIMARY KEY (application_id, student_id)
);

-- ---------- ASSIGNMENTS (final students chosen by the awarded university) ----------
CREATE TABLE project_assignments (
  id              BIGSERIAL PRIMARY KEY,
  project_id      BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  application_id  BIGINT NOT NULL,
  student_id      BIGINT NOT NULL,
  assigned_by     BIGINT NOT NULL REFERENCES users(id),
  assigned_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, student_id),
  -- a student can only be assigned if shortlisted in the application
  FOREIGN KEY (application_id, student_id)
    REFERENCES application_students(application_id, student_id),
  FOREIGN KEY (application_id, project_id)
    REFERENCES university_applications(id, project_id)
);

-- ---------- MILESTONES (drive the progress bar) ----------
CREATE TABLE milestones (
  id            BIGSERIAL PRIMARY KEY,
  project_id    BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title         VARCHAR(200) NOT NULL,
  description   TEXT,
  due_date      DATE,
  position      INT NOT NULL DEFAULT 1,
  status        milestone_status NOT NULL DEFAULT 'pending',
  completed_by  BIGINT REFERENCES users(id),
  completed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_milestones_project ON milestones(project_id, position);

-- Progress % = completed milestones / total milestones
CREATE VIEW project_progress AS
SELECT
  p.id AS project_id,
  COUNT(m.id) AS total_milestones,
  COUNT(m.id) FILTER (WHERE m.status = 'completed') AS completed_milestones,
  CASE WHEN COUNT(m.id) = 0 THEN 0
       ELSE ROUND(100.0 * COUNT(m.id) FILTER (WHERE m.status = 'completed') / COUNT(m.id))::int
  END AS progress_percent
FROM projects p
LEFT JOIN milestones m ON m.project_id = p.id
GROUP BY p.id;

-- ---------- COMMENTS & FILES ----------
CREATE TABLE project_comments (
  id          BIGSERIAL PRIMARY KEY,
  project_id  BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id     BIGINT NOT NULL REFERENCES users(id),
  body        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_comments_project ON project_comments(project_id, created_at);

CREATE TABLE project_files (
  id            BIGSERIAL PRIMARY KEY,
  project_id    BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  milestone_id  BIGINT REFERENCES milestones(id) ON DELETE SET NULL,
  uploaded_by   BIGINT NOT NULL REFERENCES users(id),
  file_name     VARCHAR(255) NOT NULL,
  file_url      TEXT,                             -- link; NULL for an uploaded file
  size_bytes    INT,                              -- uploaded files only
  is_brief      BOOLEAN NOT NULL DEFAULT FALSE,   -- attached to the problem itself, visible to everyone who can see it
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_files_project ON project_files(project_id, created_at);

-- Uploaded bytes live apart so listing files never loads them
CREATE TABLE project_file_data (
  file_id  BIGINT PRIMARY KEY REFERENCES project_files(id) ON DELETE CASCADE,
  data     BYTEA NOT NULL
);
