-- ================================================================
--  SCHOOL MANAGEMENT SYSTEM - MySQL Database Schema
--  Run this file in MySQL Workbench or via: mysql -u root -p < database.sql
-- ================================================================

CREATE DATABASE IF NOT EXISTS jaxe_academy;
USE jaxe_academy;

-- ── USERS (shared auth table for all roles) ──────────────────────
CREATE TABLE users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_code   VARCHAR(30)  NOT NULL UNIQUE,   -- e.g. STU-2026-001
  full_name   VARCHAR(100) NOT NULL,
  email       VARCHAR(100) UNIQUE,
  phone       VARCHAR(20),
  password    VARCHAR(255) NOT NULL,
  role        ENUM('student','parent','teacher','admin','librarian') NOT NULL,
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── CLASSES ──────────────────────────────────────────────────────
CREATE TABLE classes (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(50) NOT NULL,            -- e.g. "Stage 7A"
  section     ENUM('nursery','primary','secondary','cambridge') NOT NULL,
  teacher_id  INT,                             -- class teacher
  academic_year VARCHAR(10) NOT NULL,          -- e.g. "2025-2026"
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ── STUDENTS ─────────────────────────────────────────────────────
CREATE TABLE students (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NOT NULL UNIQUE,
  reg_number    VARCHAR(30) NOT NULL UNIQUE,   -- e.g. STU-2026-001
  class_id      INT,
  parent_id     INT,                           -- linked parent user
  date_of_birth DATE,
  gender        ENUM('male','female','other'),
  address       TEXT,
  admission_date DATE DEFAULT (CURRENT_DATE),
  status        ENUM('active','graduated','transferred','suspended') DEFAULT 'active',
  FOREIGN KEY (user_id)   REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id)  REFERENCES classes(id) ON DELETE SET NULL,
  FOREIGN KEY (parent_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ── SUBJECTS ─────────────────────────────────────────────────────
CREATE TABLE subjects (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  code        VARCHAR(20)  NOT NULL UNIQUE,    -- e.g. "MATH101"
  section     ENUM('nursery','primary','secondary','cambridge'),
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ── CLASS SUBJECTS (which subjects belong to which class) ────────
CREATE TABLE class_subjects (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  class_id    INT NOT NULL,
  subject_id  INT NOT NULL,
  teacher_id  INT,
  UNIQUE(class_id, subject_id),
  FOREIGN KEY (class_id)   REFERENCES classes(id)  ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (teacher_id) REFERENCES users(id)    ON DELETE SET NULL
);

-- ── GRADES / RESULTS ─────────────────────────────────────────────
CREATE TABLE grades (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  student_id   INT NOT NULL,
  subject_id   INT NOT NULL,
  class_id     INT NOT NULL,
  term         ENUM('term1','term2','term3') NOT NULL,
  academic_year VARCHAR(10) NOT NULL,
  cat_score    DECIMAL(5,2) DEFAULT 0,         -- Continuous Assessment (40%)
  exam_score   DECIMAL(5,2) DEFAULT 0,         -- Final Exam (60%)
  total_score  DECIMAL(5,2) GENERATED ALWAYS AS
               (ROUND((cat_score * 0.4) + (exam_score * 0.6), 2)) STORED,
  grade_letter VARCHAR(2)   GENERATED ALWAYS AS (
    CASE
      WHEN ROUND((cat_score * 0.4) + (exam_score * 0.6), 2) >= 80 THEN 'A'
      WHEN ROUND((cat_score * 0.4) + (exam_score * 0.6), 2) >= 70 THEN 'B'
      WHEN ROUND((cat_score * 0.4) + (exam_score * 0.6), 2) >= 60 THEN 'C'
      WHEN ROUND((cat_score * 0.4) + (exam_score * 0.6), 2) >= 50 THEN 'D'
      ELSE 'F'
    END
  ) STORED,
  remarks      TEXT,
  recorded_by  INT,
  recorded_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(student_id, subject_id, term, academic_year),
  FOREIGN KEY (student_id)  REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id)  REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id)    REFERENCES classes(id)  ON DELETE CASCADE,
  FOREIGN KEY (recorded_by) REFERENCES users(id)    ON DELETE SET NULL
);

-- ── ATTENDANCE ───────────────────────────────────────────────────
CREATE TABLE attendance (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  student_id  INT NOT NULL,
  class_id    INT NOT NULL,
  date        DATE NOT NULL,
  status      ENUM('present','absent','late','excused') DEFAULT 'present',
  notes       TEXT,
  marked_by   INT,
  UNIQUE(student_id, date),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id)   REFERENCES classes(id)  ON DELETE CASCADE,
  FOREIGN KEY (marked_by)  REFERENCES users(id)    ON DELETE SET NULL
);

-- ── FEES ─────────────────────────────────────────────────────────
CREATE TABLE fee_types (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,           -- e.g. "Tuition Fee Term 1"
  amount      DECIMAL(10,2) NOT NULL,
  section     ENUM('nursery','primary','secondary','cambridge','all') DEFAULT 'all',
  term        ENUM('term1','term2','term3','annual'),
  academic_year VARCHAR(10) NOT NULL,
  due_date    DATE,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE fee_payments (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  student_id      INT NOT NULL,
  fee_type_id     INT NOT NULL,
  amount_paid     DECIMAL(10,2) NOT NULL,
  payment_method  ENUM('cash','bank_transfer','mobile_money','card') DEFAULT 'cash',
  reference_no    VARCHAR(50) UNIQUE,          -- bank/MoMo ref
  payment_date    DATE DEFAULT (CURRENT_DATE),
  received_by     INT,
  notes           TEXT,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id)   REFERENCES students(id)   ON DELETE CASCADE,
  FOREIGN KEY (fee_type_id)  REFERENCES fee_types(id)  ON DELETE CASCADE,
  FOREIGN KEY (received_by)  REFERENCES users(id)       ON DELETE SET NULL
);

-- ── EVENTS ───────────────────────────────────────────────────────
CREATE TABLE events (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(200) NOT NULL,
  description TEXT,
  event_date  DATE NOT NULL,
  end_date    DATE NULL,
  start_time  TIME,
  end_time    TIME,
  location    VARCHAR(200),
  category    VARCHAR(80) NOT NULL DEFAULT 'Event',
  audience    VARCHAR(120) NOT NULL DEFAULT 'All Students',
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_by  INT,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  KEY idx_events_published_date (is_published, event_date),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ── SAMPLE DATA ──────────────────────────────────────────────────
-- Do not ship a default administrator account.
-- Create the first administrator using: npm run create-admin
-- Supply ADMIN_USER_CODE, ADMIN_FULL_NAME, ADMIN_EMAIL and ADMIN_PASSWORD
-- as temporary environment variables. Use a unique password of at least 12 characters.

-- Sample classes
INSERT INTO classes (name, section, academic_year) VALUES
('Nursery 1',  'nursery',   '2025-2026'),
('Stage 1A',   'primary',   '2025-2026'),
('Stage 7A',   'secondary', '2025-2026'),
('Cambridge AS','cambridge', '2025-2026');

-- Sample subjects
INSERT INTO subjects (name, code, section) VALUES
('Mathematics',  'MATH101', 'primary'),
('English',      'ENG101',  'primary'),
('Science',      'SCI101',  'primary'),
('Mathematics',  'MATH201', 'secondary'),
('English',      'ENG201',  'secondary'),
('Physics',      'PHY201',  'secondary'),
('Chemistry',    'CHEM201', 'secondary'),
('Biology',      'BIO201',  'secondary');

-- Sample fee types
INSERT INTO fee_types (name, amount, section, term, academic_year, due_date) VALUES
('Tuition Fee - Term 1', 150000, 'primary',   'term1', '2025-2026', '2025-09-30'),
('Tuition Fee - Term 1', 200000, 'secondary', 'term1', '2025-2026', '2025-09-30'),
('Activity Fee',          20000, 'all',       'term1', '2025-2026', '2025-09-30'),
('Tuition Fee - Term 2', 150000, 'primary',   'term2', '2025-2026', '2026-01-15'),
('Tuition Fee - Term 2', 200000, 'secondary', 'term2', '2025-2026', '2026-01-15');



-- ── DIGITAL LIBRARY (uploaded learning files) ───────────────────
CREATE TABLE library_resources (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(180) NOT NULL,
  description VARCHAR(1000) NULL,
  category VARCHAR(40) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  stored_filename VARCHAR(100) NOT NULL,
  mime_type VARCHAR(120) NOT NULL,
  file_size BIGINT UNSIGNED NOT NULL,
  status ENUM('active','archived') NOT NULL DEFAULT 'active',
  created_by INT NOT NULL,
  updated_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_library_category_created (category, created_at),
  KEY idx_library_created_by (created_by),
  KEY idx_library_status_created (status, created_at),
  CONSTRAINT fk_library_resources_user FOREIGN KEY (created_by) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_library_resources_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
);

-- ── PHYSICAL LIBRARY (separate from digital library_resources) ──
CREATE TABLE library_books (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  isbn VARCHAR(20) NULL,
  title VARCHAR(180) NOT NULL,
  author VARCHAR(150) NOT NULL,
  publisher VARCHAR(150) NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'General',
  shelf_location VARCHAR(80) NOT NULL,
  total_copies INT UNSIGNED NOT NULL DEFAULT 1,
  available_copies INT UNSIGNED NOT NULL DEFAULT 1,
  status ENUM('active','archived') NOT NULL DEFAULT 'active',
  created_by INT NOT NULL,
  updated_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_library_books_isbn (isbn),
  KEY idx_library_books_title (title),
  KEY idx_library_books_category_status (category, status),
  CONSTRAINT fk_library_books_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_library_books_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE library_loans (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  book_id BIGINT UNSIGNED NOT NULL,
  borrower_user_id INT NOT NULL,
  borrower_type ENUM('student','teacher') NOT NULL,
  borrower_school_id VARCHAR(30) NOT NULL,
  issued_by INT NOT NULL,
  returned_to INT NULL,
  issue_date DATE NOT NULL,
  due_date DATE NOT NULL,
  returned_at DATETIME NULL,
  status ENUM('borrowed','returned','lost') NOT NULL DEFAULT 'borrowed',
  notes VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_library_loans_borrower_status (borrower_user_id, status),
  KEY idx_library_loans_due_status (due_date, status),
  KEY idx_library_loans_book_status (book_id, status),
  KEY idx_library_loans_school_id (borrower_school_id),
  CONSTRAINT fk_library_loans_book FOREIGN KEY (book_id) REFERENCES library_books(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_library_loans_borrower FOREIGN KEY (borrower_user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_library_loans_issued_by FOREIGN KEY (issued_by) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_library_loans_returned_to FOREIGN KEY (returned_to) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
);
