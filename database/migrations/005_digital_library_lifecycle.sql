-- Digital Library lifecycle controls.
-- Apply after 001_create_library_resources.sql.
-- Archived files are retained and can be restored by an administrator.

ALTER TABLE library_resources
  ADD COLUMN status ENUM('active','archived') NOT NULL DEFAULT 'active',
  ADD COLUMN updated_by INT NULL,
  ADD KEY idx_library_status_created (status, created_at),
  ADD CONSTRAINT fk_library_resources_updated_by FOREIGN KEY (updated_by) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL;
