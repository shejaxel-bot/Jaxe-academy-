-- Shared events and academic-calendar management.
-- Apply once after confirming a current database backup.
-- Existing events remain visible; new fields have safe defaults.

ALTER TABLE events
  ADD COLUMN end_date DATE NULL,
  ADD COLUMN category VARCHAR(80) NOT NULL DEFAULT 'Event',
  ADD COLUMN audience VARCHAR(120) NOT NULL DEFAULT 'All Students',
  ADD COLUMN is_published TINYINT(1) NOT NULL DEFAULT 1;

CREATE INDEX idx_events_published_date ON events (is_published, event_date);

-- Preserve the existing 2026 public calendar content in the shared table.
INSERT INTO events (title,event_date,category,audience,is_published)
SELECT 'School Opens — Term 1','2026-01-20','Term Start','All Students',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='School Opens — Term 1' AND event_date='2026-01-20');
INSERT INTO events (title,event_date,category,audience,is_published)
SELECT 'Term 1 Fee Deadline','2026-02-15','Finance','Parents',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Term 1 Fee Deadline' AND event_date='2026-02-15');
INSERT INTO events (title,event_date,category,audience,is_published)
SELECT 'Cambridge Registration Closes','2026-03-01','Exams','Cambridge Students',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Cambridge Registration Closes' AND event_date='2026-03-01');
INSERT INTO events (title,event_date,end_date,category,audience,is_published)
SELECT 'Term 1 Examinations','2026-03-23','2026-04-04','Exams','All Students',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Term 1 Examinations' AND event_date='2026-03-23');
INSERT INTO events (title,event_date,category,audience,is_published)
SELECT 'Term 1 Closes','2026-04-04','Term End','All Students',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Term 1 Closes' AND event_date='2026-04-04');
INSERT INTO events (title,event_date,category,audience,is_published)
SELECT 'School Opens — Term 2','2026-04-28','Term Start','All Students',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='School Opens — Term 2' AND event_date='2026-04-28');
INSERT INTO events (title,event_date,category,audience,is_published)
SELECT 'Science Fair Exhibition','2026-05-08','Event','All Students',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Science Fair Exhibition' AND event_date='2026-05-08');
INSERT INTO events (title,event_date,category,audience,is_published)
SELECT 'Parent-Teacher Meeting','2026-05-14','Meeting','Parents & Teachers',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Parent-Teacher Meeting' AND event_date='2026-05-14');
INSERT INTO events (title,event_date,category,audience,is_published)
SELECT 'Culture Day','2026-05-17','Event','All Students',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Culture Day' AND event_date='2026-05-17');
INSERT INTO events (title,event_date,category,audience,is_published)
SELECT 'Sports Day','2026-05-25','Event','All Students',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Sports Day' AND event_date='2026-05-25');
INSERT INTO events (title,event_date,category,audience,is_published)
SELECT 'End of Term Exams','2026-06-01','Academic','All Students',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='End of Term Exams' AND event_date='2026-06-01');
INSERT INTO events (title,event_date,category,audience,is_published)
SELECT 'Graduation Ceremony','2026-06-20','Event','Cambridge & S6',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Graduation Ceremony' AND event_date='2026-06-20');
INSERT INTO events (title,event_date,end_date,category,audience,is_published)
SELECT 'Term 2 Examinations','2026-06-29','2026-07-10','Exams','All Students',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Term 2 Examinations' AND event_date='2026-06-29');
INSERT INTO events (title,event_date,category,audience,is_published)
SELECT 'Term 2 Closes','2026-07-10','Term End','All Students',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Term 2 Closes' AND event_date='2026-07-10');
INSERT INTO events (title,event_date,category,audience,is_published)
SELECT 'School Opens — Term 3','2026-07-28','Term Start','All Students',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='School Opens — Term 3' AND event_date='2026-07-28');
INSERT INTO events (title,event_date,end_date,category,audience,is_published)
SELECT 'Term 3 Final Examinations','2026-10-13','2026-10-24','Exams','All Students',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='Term 3 Final Examinations' AND event_date='2026-10-13');
INSERT INTO events (title,event_date,category,audience,is_published)
SELECT 'School Year Closes','2026-10-24','Term End','All Students',1
WHERE NOT EXISTS (SELECT 1 FROM events WHERE title='School Year Closes' AND event_date='2026-10-24');
