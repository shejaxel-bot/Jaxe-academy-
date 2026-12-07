-- Physical library inventory and circulation.
-- Apply once to the existing Jaxe Academy TiDB/MySQL database.
-- Additive migration: preserves users and digital library resources.

ALTER TABLE users
  MODIFY COLUMN role ENUM('student','parent','teacher','admin','librarian') NOT NULL;

CREATE TABLE IF NOT EXISTS library_books (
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
  CONSTRAINT fk_library_books_created_by FOREIGN KEY (created_by) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_library_books_updated_by FOREIGN KEY (updated_by) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS library_loans (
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
  CONSTRAINT fk_library_loans_book FOREIGN KEY (book_id) REFERENCES library_books(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_library_loans_borrower FOREIGN KEY (borrower_user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_library_loans_issued_by FOREIGN KEY (issued_by) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_library_loans_returned_to FOREIGN KEY (returned_to) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL
);
