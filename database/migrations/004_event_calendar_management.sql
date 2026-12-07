-- Shared events and academic-calendar management.
-- Apply once after confirming a current database backup.
-- Existing events remain visible; new fields have safe defaults.

ALTER TABLE events
  ADD COLUMN category VARCHAR(80) NOT NULL DEFAULT 'Event',
  ADD COLUMN audience VARCHAR(120) NOT NULL DEFAULT 'All Students',
  ADD COLUMN is_published TINYINT(1) NOT NULL DEFAULT 1;

CREATE INDEX idx_events_published_date ON events (is_published, event_date);
