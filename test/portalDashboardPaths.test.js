const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

for (const role of ['student', 'parent', 'teacher']) {
  test(`${role} dashboard uses valid root-relative homepage and logo paths`, () => {
    const html = fs.readFileSync(path.join(root, `${role}-dashboard.html`), 'utf8');
    assert.match(html, /href="index\.html"/);
    assert.match(html, /src="Jaxe logo\.png"/);
    assert.doesNotMatch(html, /(?:href|src)="\.\.\//);
  });
}

test('portal logout redirects to the root homepage', () => {
  const script = fs.readFileSync(path.join(root, 'pages/portal-assets/portal.js'), 'utf8');
  assert.match(script, /location\.replace\('index\.html\?portal='/);
  assert.doesNotMatch(script, /location\.replace\('\.\.\/index\.html/);
});
