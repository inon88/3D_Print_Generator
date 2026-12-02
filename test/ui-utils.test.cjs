const test = require('node:test');
const assert = require('node:assert/strict');
const { escapeHtml, cleanErrorMessage, splitErrorMessage, plateCountLabel, plateGridFor } = require('../ui-utils.cjs');

test('escapeHtml escapes markup characters', () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
});

test('cleanErrorMessage removes the IPC prefix', () => {
  assert.equal(cleanErrorMessage("Error invoking remote method 'tools:render': Error: Boom"), 'Boom');
  assert.equal(cleanErrorMessage(''), 'Something went wrong.');
});

test('splitErrorMessage separates the OpenSCAD output', () => {
  const { summary, details } = splitErrorMessage('Failed\n\nOpenSCAD output:\nline 1\nline 2');
  assert.equal(summary, 'Failed');
  assert.equal(details, 'line 1\nline 2');
  assert.deepEqual(splitErrorMessage('Plain'), { summary: 'Plain', details: '' });
});

test('plate labels and grid sizes', () => {
  assert.equal(plateCountLabel('1x1'), '1 plate');
  assert.equal(plateCountLabel('2x3'), '6 plates · 2 × 3');
  assert.equal(plateGridFor(100, -100, 256, 268, 8), '1x1');
  assert.equal(plateGridFor(300, -300, 256, 268, 8), '2x2');
  assert.equal(plateGridFor(99999, -99999, 256, 268, 8), '8x8');
});
