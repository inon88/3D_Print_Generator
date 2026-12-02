const test = require('node:test');
const assert = require('node:assert/strict');
const { planZipImport, safePath } = require('../zip-import.cjs');
const { readZip, writeZip } = require('../mesh-transform.cjs');

const file = (name, text = 'x') => ({ name, data: Buffer.from(text) });

test('unsafe, hidden and dependency paths are dropped', () => {
  assert.equal(safePath('../evil.scad'), null);
  assert.equal(safePath('/abs/evil.scad'), null);
  assert.equal(safePath('C:/evil.scad'), null);
  assert.equal(safePath('a/../../b.scad'), null);
  assert.equal(safePath('.git/config'), null);
  assert.equal(safePath('lib/node_modules/x.scad'), null);
  assert.equal(safePath('__MACOSX/._a.scad'), null);
  assert.equal(safePath('a\\b.scad'), 'a/b.scad');
});

test('the single top folder is removed and the shallowest main file is the entry', () => {
  const plan = planZipImport([
    file('repo-main/'), file('repo-main/lib/util.scad'), file('repo-main/main.scad'), file('repo-main/README.md'), file('repo-main/.gitignore')
  ], 'repo-main');
  assert.equal(plan.entry, 'main.scad');
  assert.deepEqual(plan.files.map(item => item.path).sort(), ['README.md', 'lib/util.scad', 'main.scad']);
});

test('a file named like the archive wins among equally deep candidates', () => {
  const plan = planZipImport([file('a.scad'), file('box.scad'), file('z.scad')], 'box');
  assert.equal(plan.entry, 'box.scad');
});

test('archives without .scad files or usable files are rejected', () => {
  assert.throws(() => planZipImport([file('readme.txt')]), /no \.scad/);
  assert.throws(() => planZipImport([file('../x.scad')]), /no usable files/);
});

test('works on entries read from a real ZIP', () => {
  const zip = writeZip([{ name: 'p/main.scad', data: Buffer.from('cube(1);') }, { name: 'p/lib/a.scad', data: Buffer.from('//') }]);
  const plan = planZipImport(readZip(Buffer.from(zip)), 'p');
  assert.equal(plan.entry, 'main.scad');
  assert.equal(plan.files.length, 2);
});
