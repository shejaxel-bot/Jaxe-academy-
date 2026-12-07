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

-- Preserve the detailed public Events cards (time, location and description).
UPDATE events SET description='Annual student science exhibition showcasing innovative projects across all secondary classes. Parents and community members are welcome to attend.',start_time='09:00:00',end_time='16:00:00',location='Kibagabaga Campus',category='Academic' WHERE title='Science Fair Exhibition' AND event_date='2026-05-08';
UPDATE events SET description='Term 3 parent-teacher conferences. Please confirm your attendance slot with the class teacher.',start_time='08:00:00',end_time='12:00:00',location='Both Campuses',category='Academic' WHERE title='Parent-Teacher Meeting' AND event_date='2026-05-14';
UPDATE events SET description='A vibrant celebration of Rwandan culture featuring traditional music, dance, art, and food. Students perform prepared cultural presentations.',location='Gahanga Campus',category='Arts & Culture' WHERE title='Culture Day' AND event_date='2026-05-17';
UPDATE events SET description='Annual inter-class athletics competition. Events include track, field, football, basketball, and volleyball. Trophies awarded to top classes.',start_time='08:00:00',end_time='17:00:00',location='Kibagabaga Grounds',category='Sports' WHERE title='Sports Day' AND event_date='2026-05-25';
UPDATE events SET end_date='2026-06-14',description='Term 3 final examinations for all classes. Timetable available from class teachers and the admin office.',start_time='07:30:00',end_time='12:00:00',location='All Campuses',category='Academic' WHERE title='End of Term Exams' AND event_date='2026-06-01';
UPDATE events SET description='Graduation for Cambridge A-Level leavers and Secondary Stage 13 students. Dress code: formal.',start_time='09:00:00',end_time='13:00:00',location='Kibagabaga Campus Hall',category='Academic' WHERE title='Graduation Ceremony' AND event_date='2026-06-20';
