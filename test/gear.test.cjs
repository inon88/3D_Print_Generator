const test = require('node:test');
const assert = require('node:assert/strict');
const { buildGearMesh, gearManifest } = require('../gear.cjs');

const defaults = Object.fromEntries(gearManifest().parameters.map(item => [item.name, item.default]));

// A closed, consistently oriented mesh uses every directed edge once, together with its reverse.
// Returns the signed volume (positive when the faces point outward).
function checkClosed({ positions, indices }) {
  const edges = new Map();
  for (let t = 0; t < indices.length; t += 3) {
    for (let e = 0; e < 3; e++) {
      const key = `${indices[t + e]}>${indices[t + (e + 1) % 3]}`;
      edges.set(key, (edges.get(key) || 0) + 1);
    }
  }
  for (const [edge, count] of edges) {
    assert.equal(count, 1, `edge ${edge} used ${count} times`);
    const [a, b] = edge.split('>');
    assert.ok(edges.has(`${b}>${a}`), `edge ${edge} has no opposite`);
  }
  let volume = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map(e => indices[t + e] * 3);
    volume += (positions[a] * (positions[b + 1] * positions[c + 2] - positions[b + 2] * positions[c + 1])
      - positions[a + 1] * (positions[b] * positions[c + 2] - positions[b + 2] * positions[c])
      + positions[a + 2] * (positions[b] * positions[c + 1] - positions[b + 1] * positions[c])) / 6;
  }
  return volume;
}

test('gear with a bore is closed, outward facing, and has a plausible volume', () => {
  const mesh = buildGearMesh(defaults);
  const volume = checkClosed(mesh);
  const pitchVolume = Math.PI * 20 ** 2 * 6; // pitch circle (module 2 x 20 teeth / 2 = 20 mm radius)
  assert.ok(volume > 0.6 * pitchVolume - Math.PI * 2.5 ** 2 * 6 && volume < 1.2 * pitchVolume, `volume ${volume}`);
  assert.equal(mesh.info.outerDiameter, 44);
});

test('solid gear without a bore is closed too', () => {
  assert.ok(checkClosed(buildGearMesh({ ...defaults, bore_mm: 0 })) > 0);
});

test('a bore that does not fit is rejected', () => {
  assert.throws(() => buildGearMesh({ ...defaults, bore_mm: 40 }), /bore is too large/);
});

test('the gear worker writes a valid binary STL and a 3MF', async () => {
  const { Worker } = require('node:worker_threads');
  const path = require('node:path');
  const run = format => new Promise((resolve, reject) => {
    const worker = new Worker(path.join(__dirname, '..', 'gear-worker.cjs'), { workerData: { values: defaults, format, name: 'Gear' } });
    worker.once('message', message => (message.error ? reject(new Error(message.error)) : resolve(Buffer.from(message.output))));
    worker.once('error', reject);
  });
  const stl = await run('stl');
  assert.equal(stl.length, 84 + stl.readUInt32LE(80) * 50);
  assert.equal((await run('3mf')).subarray(0, 2).toString(), 'PK');
});
