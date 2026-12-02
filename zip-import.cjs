// Turns the entries of a ZIP archive (a downloaded GitHub repository, for instance) into an OpenSCAD
// project: safe relative paths, one common top folder removed, and the main .scad file picked.

const MAX_FILES = 5000;
const MAX_BYTES = 150 * 1024 * 1024;

function safePath(name) {
  const normalized = String(name).replace(/\\/g, '/');
  if (!normalized || normalized.startsWith('/') || /^[A-Za-z]:/.test(normalized)) return null;
  const parts = normalized.split('/').filter(part => part !== '' && part !== '.');
  if (!parts.length || parts.includes('..')) return null;
  // Same exclusions as the project folder import: hidden files, .git, node_modules.
  if (parts.some(part => part.startsWith('.') || part === 'node_modules' || part === '__MACOSX')) return null;
  return parts.join('/');
}

// entries: [{ name, data }]; zipName: file name without extension, used to prefer a matching .scad.
function planZipImport(entries, zipName = '') {
  const files = [];
  let bytes = 0;
  for (const entry of entries) {
    if (String(entry.name).endsWith('/')) continue;
    const relative = safePath(entry.name);
    if (!relative) continue;
    bytes += entry.data.length;
    if (bytes > MAX_BYTES || files.length >= MAX_FILES) throw new Error('The archive is too large (maximum 150 MB and 5,000 files).');
    files.push({ path: relative, data: entry.data });
  }
  if (!files.length) throw new Error('The archive contains no usable files.');

  // GitHub archives wrap everything in one folder; drop it so include/use paths match the repository.
  const first = files[0].path.split('/');
  if (first.length > 1 && files.every(file => file.path.startsWith(first[0] + '/'))) {
    for (const file of files) file.path = file.path.slice(first[0].length + 1);
  }

  const scad = files.filter(file => file.path.toLowerCase().endsWith('.scad'));
  if (!scad.length) throw new Error('The archive contains no .scad file.');
  const depth = file => file.path.split('/').length;
  const score = file => {
    const base = file.path.split('/').pop().toLowerCase();
    const preferred = base === 'main.scad' || base === zipName.toLowerCase() + '.scad' ? 0 : 1;
    return [depth(file), preferred, file.path];
  };
  scad.sort((a, b) => {
    const [da, pa, na] = score(a);
    const [db, pb, nb] = score(b);
    return da - db || pa - pb || na.localeCompare(nb);
  });
  return { files, entry: scad[0].path, scadCount: scad.length };
}

module.exports = { planZipImport, safePath, MAX_FILES, MAX_BYTES };
