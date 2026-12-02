// Pure helpers for the renderer (no DOM, no three.js), so they can be tested with node --test.

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

// ipcRenderer.invoke prefixes main-process errors with "Error invoking remote method '…': Error: ".
function cleanErrorMessage(message) {
  return String(message || 'Something went wrong.').replace(/^Error invoking remote method '[^']+':\s*(?:\w*Error:\s*)?/, '');
}

function splitErrorMessage(message) {
  const text = cleanErrorMessage(message);
  const marker = text.search(/\n\s*\n?OpenSCAD output:\n/);
  if (marker < 0) return { summary: text, details: '' };
  return { summary: text.slice(0, marker).trim(), details: text.slice(marker).replace(/^\s*OpenSCAD output:\n/, '').trim() };
}

function plateCountLabel(layout) {
  const [columns, rows] = layout.split('x').map(Number);
  const count = columns * rows;
  return count === 1 ? '1 plate' : `${count} plates · ${columns} × ${rows}`;
}

// Columns (+X) and rows (−Y) of plates needed to cover a model whose bounds reach maxX and minY.
function plateGridFor(maxX, minY, plateSize, pitch, limit) {
  const half = plateSize / 2 + 0.5;
  const count = extent => Math.min(limit, Math.max(1, Math.ceil((extent - half) / pitch) + 1));
  return `${count(maxX)}x${count(-minY)}`;
}

module.exports = { escapeHtml, cleanErrorMessage, splitErrorMessage, plateCountLabel, plateGridFor };
