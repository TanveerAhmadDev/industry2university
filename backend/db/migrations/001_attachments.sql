-- Uploaded files and brief attachments. Safe to run more than once.
-- psql "$DATABASE_URL" -f db/migrations/001_attachments.sql
BEGIN;
ALTER TABLE project_files ALTER COLUMN file_url DROP NOT NULL;                             -- NULL for uploads
ALTER TABLE project_files ADD COLUMN IF NOT EXISTS size_bytes INT;                         -- NULL for links
ALTER TABLE project_files ADD COLUMN IF NOT EXISTS is_brief BOOLEAN NOT NULL DEFAULT FALSE; -- attached to the problem itself
CREATE INDEX IF NOT EXISTS idx_files_project ON project_files(project_id, created_at);
CREATE TABLE IF NOT EXISTS project_file_data (
  file_id  BIGINT PRIMARY KEY REFERENCES project_files(id) ON DELETE CASCADE,
  data     BYTEA NOT NULL
);
COMMIT;
