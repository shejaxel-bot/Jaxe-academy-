const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.resolve(__dirname, '../index.js'), 'utf8');

test('only administrators can update student enrollment and personal records', () => {
  const route = source.match(/router\.put\('\/students\/:id',[\s\S]*?\n\);/);
  assert.ok(route, 'student update route must exist');
  assert.match(route[0], /protect,\s*authorize\('admin'\)/);
  assert.doesNotMatch(route[0], /authorize\([^)]*'teacher'/);
  assert.match(route[0], /studentCtrl\.updateStudent/);
});
