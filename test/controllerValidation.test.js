const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const dbPath = path.resolve(__dirname, '../db.js');

const response = () => ({
  statusCode: 200, body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

const load = (filename, dbMock) => {
  require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: dbMock };
  const modulePath = path.resolve(__dirname, '..', filename);
  delete require.cache[modulePath];
  return require('../' + filename);
};

test('single grade accepts YYYY-YYYY academic year', async () => {
  let calls = 0;
  const controller = load('gradeController.js', { execute: async () => { calls++; return [{}, []]; } });
  const res = response();
  await controller.recordGrade({
    body: { student_id: 1, subject_id: 2, class_id: 3, term: 'term1', academic_year: '2026-2027', cat_score: 80, exam_score: 90 },
    user: { id: 4 },
  }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(calls, 1);
});

test('single grade rejects malformed academic year before database access', async () => {
  let calls = 0;
  const controller = load('gradeController.js', { execute: async () => { calls++; return [{}, []]; } });
  const res = response();
  await controller.recordGrade({
    body: { student_id: 1, subject_id: 2, class_id: 3, term: 'term1', academic_year: '2026/2027', cat_score: 80, exam_score: 90 },
    user: { id: 4 },
  }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(calls, 0);
});

test('bulk grades accept YYYY-YYYY academic year', async () => {
  let inserts = 0;
  const conn = {
    beginTransaction: async () => {},
    execute: async () => { inserts++; return [{}, []]; },
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
  };
  const controller = load('gradeController.js', { getConnection: async () => conn });
  const res = response();
  await controller.recordBulkGrades({
    body: { subject_id: 2, class_id: 3, term: 'term1', academic_year: '2026-2027', grades: [{ student_id: 1, cat_score: 80, exam_score: 90 }] },
    user: { id: 4 },
  }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(inserts, 1);
});

test('bulk grades reject malformed academic year before database access', async () => {
  let calls = 0;
  const controller = load('gradeController.js', { getConnection: async () => { calls++; throw Error('unexpected connection'); } });
  const res = response();
  await controller.recordBulkGrades({
    body: { subject_id: 2, class_id: 3, term: 'term1', academic_year: '2026', grades: [{ student_id: 1 }] },
    user: { id: 4 },
  }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(calls, 0);
});

test('attendance accepts a valid calendar date', async () => {
  let calls = 0;
  const controller = load('attendanceController.js', { execute: async () => { calls++; return [{}, []]; } });
  const res = response();
  await controller.markAttendance({
    body: { student_id: 1, class_id: 3, date: '2026-12-07', status: 'present' },
    user: { id: 4 },
  }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(calls, 1);
});

test('attendance rejects impossible calendar dates', async () => {
  let calls = 0;
  const controller = load('attendanceController.js', { execute: async () => { calls++; return [{}, []]; } });
  const res = response();
  await controller.markAttendance({
    body: { student_id: 1, class_id: 3, date: '2026-02-30', status: 'present' },
    user: { id: 4 },
  }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(calls, 0);
});


test('subject teacher report card queries include only assigned subjects', async () => {
  const calls = [];
  const controller = load('gradeController.js', {
    execute: async (sql, params) => {
      calls.push({ sql, params });
      if (calls.length === 1) return [[{ reg_number: 'STU-51', full_name: 'Test Student', class_name: 'Primary 3', section: 'primary', gender: 'female' }], []];
      if (calls.length === 2) return [[{ subject: 'Mathematics', code: 'MATH', total_score: 85, grade_letter: 'A' }], []];
      return [[{ student_id: 51, class_rank: 1, avg_score: 85 }], []];
    },
  });
  const res = response();

  await controller.getReportCard({
    params: { studentId: '51' },
    query: { term: 'term1', academic_year: '2026-2027' },
    teacherSubjectIds: [12, 14],
  }, res);

  assert.equal(res.statusCode, 200);
  assert.match(calls[1].sql, /g\.subject_id IN \(\?,\?\)/);
  assert.deepEqual(calls[1].params, ['51', 'term1', '2026-2027', 12, 14]);
  assert.match(calls[2].sql, /subject_id IN \(\?,\?\)/);
  assert.deepEqual(calls[2].params, ['51', 'term1', '2026-2027', 12, 14]);
});


test('class attendance rejects an invalid date query before database access', async () => {
  let calls = 0;
  const controller = load('attendanceController.js', {
    execute: async () => { calls++; return [[], []]; },
  });
  const res = response();

  await controller.getClassAttendance({
    params: { classId: '3' },
    query: { date: 'not-a-date' },
  }, res);

  assert.equal(res.statusCode, 400);
  assert.equal(calls, 0);
});
