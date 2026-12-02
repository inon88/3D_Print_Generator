// Gear generator: a spur gear with straight (trapezoidal) teeth and an optional bore, built as a
// closed triangle mesh in JavaScript without OpenSCAD. The profile is a star-shaped polygon, so the
// top and bottom faces are a ring of triangles between the outer profile and a bore circle that
// uses the same angles (or a fan around the centre when there is no bore).

const GEAR_GENERATOR_VERSION = 1;
const GEAR_TOOL = Object.freeze({
  id: 'generator-gear',
  name: 'Gear',
  category: 'Generator',
  kind: 'generator',
  generator: 'gear',
  entry: 'generator.json'
});

const parameter = (name, label, type, value, group, description, extra = {}) =>
  ({ name, label, type, default: value, group, description, ...extra, source: 'generator' });

const GEAR_PARAMETERS = Object.freeze([
  parameter('teeth', 'Teeth', 'number', 20, 'Gear', 'Number of teeth.', { min: 6, step: 1, max: 120 }),
  parameter('module_mm', 'Module (mm)', 'number', 2, 'Gear', 'Tooth size: pitch diameter = module × teeth. Two gears mesh when their modules match.', { min: 0.5, step: 0.1, max: 6 }),
  parameter('thickness_mm', 'Thickness (mm)', 'number', 6, 'Gear', 'Height of the gear.', { min: 1, step: 0.5, max: 60 }),
  parameter('tooth_tip_percent', 'Tooth tip width (%)', 'number', 45, 'Gear', 'Width of the tooth tip compared with its base. Lower is pointier.', { min: 20, step: 5, max: 90 }),
  parameter('bore_mm', 'Bore diameter (mm)', 'number', 5, 'Bore', 'Hole for the shaft (0 = solid gear).', { min: 0, step: 0.1, max: 100 }),
  parameter('plate_color', 'Colour', 'string', 'LightSkyBlue', 'Colour', '3MF and preview colour.', { options: ['White', 'Ivory', 'Beige', 'LightGray', 'LightSkyBlue', 'Pink'] })
]);

function gearManifest(createdAt = new Date().toISOString()) {
  return {
    ...GEAR_TOOL,
    sourceUrl: '',
    parameters: GEAR_PARAMETERS.map(item => ({ ...item, options: item.options ? [...item.options] : undefined })),
    generatorVersion: GEAR_GENERATOR_VERSION,
    createdAt
  };
}

function gearDimensions(values) {
  const teeth = Math.round(Number(values.teeth));
  const module = Number(values.module_mm);
  const pitchRadius = module * teeth / 2;
  return { teeth, module, pitchRadius, tipRadius: pitchRadius + module, rootRadius: pitchRadius - 1.25 * module };
}

// values: { teeth, module_mm, thickness_mm, tooth_tip_percent, bore_mm } -> { positions, indices, items, info }
function buildGearMesh(values) {
  const { teeth, module, pitchRadius, tipRadius, rootRadius } = gearDimensions(values);
  const height = Number(values.thickness_mm);
  const bore = Number(values.bore_mm) || 0;
  const tip = Number(values.tooth_tip_percent) / 100;
  if (!(teeth >= 6) || !(module > 0) || !(height > 0)) throw new Error('The gear settings are invalid.');
  if (bore > 0 && bore / 2 + 1 > rootRadius) throw new Error('The bore is too large for this gear. Reduce the bore or increase the module or teeth.');

  const step = (Math.PI * 2) / teeth;
  const baseHalf = 0.27 * step;
  const tipHalf = baseHalf * tip;
  const profile = [];
  for (let tooth = 0; tooth < teeth; tooth++) {
    const center = tooth * step;
    profile.push([rootRadius, center - baseHalf], [tipRadius, center - tipHalf], [tipRadius, center + tipHalf], [rootRadius, center + baseHalf]);
  }
  const count = profile.length;
  const boreRadius = bore / 2;
  const positions = [];
  const point = (radius, angle, z) => positions.push(radius * Math.cos(angle), radius * Math.sin(angle), z);
  // Vertex layout: outer bottom [0, count), outer top [count, 2count), then bore bottom/top, or two centres.
  for (const [radius, angle] of profile) point(radius, angle, 0);
  for (const [radius, angle] of profile) point(radius, angle, height);
  const indices = [];
  const next = j => (j + 1) % count;
  if (boreRadius > 0) {
    for (const [, angle] of profile) point(boreRadius, angle, 0);
    for (const [, angle] of profile) point(boreRadius, angle, height);
    const ob = j => j, ot = j => count + j, ib = j => 2 * count + j, it = j => 3 * count + j;
    for (let j = 0; j < count; j++) {
      const k = next(j);
      indices.push(ot(j), ot(k), it(k), ot(j), it(k), it(j)); // top ring
      indices.push(ob(j), ib(k), ob(k), ob(j), ib(j), ib(k)); // bottom ring
      indices.push(ob(j), ob(k), ot(k), ob(j), ot(k), ot(j)); // outer wall
      indices.push(ib(j), it(k), ib(k), ib(j), it(j), it(k)); // bore wall (faces the axis)
    }
  } else {
    const bottomCenter = positions.length / 3;
    positions.push(0, 0, 0);
    const topCenter = positions.length / 3;
    positions.push(0, 0, height);
    for (let j = 0; j < count; j++) {
      const k = next(j);
      indices.push(topCenter, j + count, k + count);
      indices.push(bottomCenter, k, j);
      indices.push(j, k, k + count, j, k + count, j + count);
    }
  }
  return {
    positions: Float32Array.from(positions),
    indices: Uint32Array.from(indices),
    items: [],
    info: { teeth, pitchDiameter: 2 * pitchRadius, outerDiameter: 2 * tipRadius, rootDiameter: 2 * rootRadius }
  };
}

module.exports = { GEAR_GENERATOR_VERSION, GEAR_PARAMETERS, GEAR_TOOL, gearManifest, gearDimensions, buildGearMesh };
