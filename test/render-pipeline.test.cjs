const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Worker } = require('node:worker_threads');
const { parseParameters } = require('../parameters.cjs');

const root = path.join(__dirname, '..');
const wasmDirectory = path.join(root, 'vendor', 'openscad-wasm');
const hasEngine = fs.existsSync(path.join(wasmDirectory, 'openscad.wasm'));

function render(sourcePath, format) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(path.join(root, 'scad-render-worker.cjs'), {
      workerData: { wasmDirectory, sourcePath, values: {}, nestedParameterOverrides: {}, format, quality: { fa: 20, fs: 2 }, fontPaths: [path.join(root, 'fonts', 'Coiny-Regular.ttf')], separateObjects: false }
    });
    worker.once('message', message => (message.error ? reject(new Error(message.error)) : resolve(Buffer.from(message.output))));
    worker.once('error', reject);
  });
}

const tools = [path.join(root, 'examples', 'bracket.scad'), ...fs.readdirSync(path.join(root, 'examples', 'library')).filter(file => file.endsWith('.scad')).map(file => path.join(root, 'examples', 'library', file))];

for (const tool of tools) {
  const name = path.basename(tool);
  test(`${name}: Customizer parameters are detected`, () => {
    assert.ok(parseParameters(fs.readFileSync(tool, 'utf8')).length >= 3);
  });
  test(`${name}: renders to a 3MF and a binary STL with the bundled engine`, { skip: !hasEngine && 'OpenSCAD WASM not downloaded', timeout: 120000 }, async () => {
    const threeMf = await render(tool, '3mf');
    assert.equal(threeMf.subarray(0, 2).toString(), 'PK'); // 3MF is a ZIP
    const stl = await render(tool, 'stl');
    const triangles = stl.readUInt32LE(80);
    assert.ok(triangles > 10);
    assert.equal(stl.length, 84 + triangles * 50);
  });
}
