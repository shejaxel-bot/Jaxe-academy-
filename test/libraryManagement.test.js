const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dbPath = path.resolve(root, 'db.js');
const controllerPath = path.resolve(root, 'libraryManagementController.js');

function response() {
  return {
    statusCode: 200, body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}
function loadController(db) {
  require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: db };
  delete require.cache[controllerPath];
  return require('../libraryManagementController');
}

test('book creation rejects missing details before database access', async () => {
  let called = false;
  const ctrl = loadController({ execute: async () => { called = true; } });
  const res = response();
  await ctrl.createBook({ body: { title: '', author: '', shelf_location: '', total_copies: 0 }, user: { id: 7 } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(called, false);
});

test('book creation records total copies as initially available stock', async () => {
  let query;
  const ctrl = loadController({ execute: async (sql, params) => { query = { sql, params }; return [{ insertId: 31 }, []]; } });
  const res = response();
  await ctrl.createBook({
    body: { title: 'Science for Schools', author: 'A. Writer', category: 'Science', shelf_location: 'A-02', total_copies: '8' },
    user: { id: 7 },
  }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(res.body.book_id, 31);
  assert.match(query.sql, /INSERT INTO library_books/);
  assert.equal(query.params[6], 8);
  assert.equal(query.params[7], 8);
  assert.equal(query.params[8], 7);
});

test('issuing a book with no shelf copies rolls back before creating a loan', async () => {
  const calls = [];
  const conn = {
    beginTransaction: async () => calls.push('begin'),
    rollback: async () => calls.push('rollback'),
    release: () => calls.push('release'),
    execute: async (sql) => { calls.push(sql); return [[{ id: 4, title: 'Unavailable', available_copies: 0, status: 'active' }], []]; },
  };
  const ctrl = loadController({ getConnection: async () => conn });
  const res = response();
  await ctrl.issueBook({ body: { book_id: 4, borrower_type: 'student', borrower_school_id: 'STU-2026-001', due_date: '2027-01-20' }, user: { id: 9 } }, res);
  assert.equal(res.statusCode, 409);
  assert.match(res.body.message, /No available copy/);
  assert.equal(calls.some(x => typeof x === 'string' && x.includes('INSERT INTO library_loans')), false);
  assert.ok(calls.includes('rollback'));
  assert.ok(calls.includes('release'));
});

test('returning an already closed loan does not increase available stock', async () => {
  const calls = [];
  const conn = {
    beginTransaction: async () => calls.push('begin'),
    rollback: async () => calls.push('rollback'),
    release: () => calls.push('release'),
    execute: async (sql) => { calls.push(sql); return [[{ id: 10, book_id: 4, status: 'returned' }], []]; },
  };
  const ctrl = loadController({ getConnection: async () => conn });
  const res = response();
  await ctrl.returnBook({ params: { id: '10' }, user: { id: 9 } }, res);
  assert.equal(res.statusCode, 409);
  assert.match(res.body.message, /already been closed/);
  assert.equal(calls.some(x => typeof x === 'string' && x.includes('UPDATE library_books')), false);
});

test('physical library API routes are restricted to administrators and librarians', () => {
  const routes = fs.readFileSync(path.join(root, 'index.js'), 'utf8');
  assert.match(routes, /const libraryStaff = \[protect, authorize\('admin', 'librarian'\)\]/);
  for (const endpoint of [
    '/library-management/summary', '/library-management/books',
    '/library-management/borrowers/:type/:schoolId', '/library-management/loans',
  ]) assert.ok(routes.includes(endpoint), 'missing protected route ' + endpoint);
  const auth = fs.readFileSync(path.join(root, 'authController.js'), 'utf8');
  assert.match(auth, /'admin', 'librarian'/);
  assert.match(auth, /librarian: 'LIB'/);
});

test('librarian login opens the protected library management page', () => {
  const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(home, /setRole\('librarian'\)/);
  assert.match(home, /librarian: 'library-management\.html'/);
  const page = fs.readFileSync(path.join(root, 'library-management.html'), 'utf8');
  assert.match(page, /!\['admin','librarian'\]\.includes\(user\.role\)/);
});

test('issuing a book rejects a due date earlier than the database date', async () => {
  const calls = [];
  const conn = {
    beginTransaction: async () => calls.push('begin'),
    rollback: async () => calls.push('rollback'),
    release: () => calls.push('release'),
    execute: async (sql) => { calls.push(sql); return [[{ is_past: 1 }], []]; },
  };
  const ctrl = loadController({ getConnection: async () => conn });
  const res = response();
  await ctrl.issueBook({ body: { book_id: 4, borrower_type: 'student', borrower_school_id: 'STU-2026-001', due_date: '2020-01-01' }, user: { id: 9 } }, res);
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /cannot be earlier than today/);
  assert.equal(calls.filter(x => typeof x === 'string' && x.startsWith('SELECT')).length, 1);
  assert.ok(calls.includes('rollback'));
});
