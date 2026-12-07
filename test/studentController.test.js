const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const dbPath = path.resolve(__dirname, '../db.js');
const controllerPath = path.resolve(__dirname, '../studentController.js');

const response = () => ({
  statusCode: 200,
  body: null,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

const loadController = (dbMock) => {
  require.cache[dbPath] = {
    id: dbPath,
    filename: dbPath,
    loaded: true,
    exports: dbMock,
  };
  delete require.cache[controllerPath];
  return require('../studentController');
};

test('subject teacher student list returns roster details but no private student contact or personal data', async () => {
  let rosterSql = '';
  const controller = loadController({
    query: async (sql) => {
      rosterSql = sql;
      return [[{ id: 51, reg_number: 'STU-51', full_name: 'Test Student', class_name: 'Primary 3', section: 'primary' }]];
    },
    execute: async () => [[{ total: 1 }]],
  });
  const res = response();

  await controller.getAllStudents({
    user: { id: 8, role: 'teacher' },
    query: {},
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.data.length, 1);
  assert.match(rosterSql, /u\.full_name/);
  assert.doesNotMatch(rosterSql, /u\.email|u\.phone|s\.gender|s\.date_of_birth|s\.status|s\.admission_date/);
});

test('administrator student list retains the full student register fields', async () => {
  let rosterSql = '';
  const controller = loadController({
    query: async (sql) => {
      rosterSql = sql;
      return [[{ id: 51, reg_number: 'STU-51', full_name: 'Test Student' }]];
    },
    execute: async () => [[{ total: 1 }]],
  });
  const res = response();

  await controller.getAllStudents({
    user: { id: 1, role: 'admin' },
    query: {},
  }, res);

  assert.equal(res.statusCode, 200);
  assert.match(rosterSql, /u\.email/);
  assert.match(rosterSql, /u\.phone/);
  assert.match(rosterSql, /s\.date_of_birth/);
  assert.match(rosterSql, /s\.status/);
});
