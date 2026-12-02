// Worker thread for the gear generator. Same reply shape as lithophane-worker.cjs.
const { parentPort, workerData } = require('node:worker_threads');
const { buildGearMesh } = require('./gear.cjs');
const { meshToStl, threeMfEntries } = require('./lithophane.cjs');
const { writeZip } = require('./mesh-transform.cjs');

function main() {
  const { values, format, name } = workerData;
  const mesh = buildGearMesh(values);
  let output;
  if (format === 'stl') {
    output = meshToStl(mesh);
  } else {
    const entries = threeMfEntries(mesh, { name, color: values.plate_color });
    output = writeZip(entries.map(entry => ({
      name: entry.name,
      data: entry.parts ? Buffer.concat(entry.parts.map(part => Buffer.from(part, 'utf8'))) : Buffer.from(entry.text, 'utf8')
    })));
  }
  const result = output.buffer.slice(output.byteOffset, output.byteOffset + output.byteLength);
  parentPort.postMessage({ output: result, itemEchoes: [], info: mesh.info }, [result]);
}

try { main(); } catch (error) { parentPort.postMessage({ error: error instanceof Error ? error.message : String(error) }); }
