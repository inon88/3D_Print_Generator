const { createHash } = require('node:crypto');

// Small LRU cache for finished preview renders. The key covers the tool, its source and the
// parameter values, so an unchanged request is answered without starting an OpenSCAD worker.
class RenderCache {
  constructor(maxEntries = 12, maxBytes = 200 * 1024 * 1024) {
    this.maxEntries = maxEntries;
    this.maxBytes = maxBytes;
    this.entries = new Map();
    this.bytes = 0;
  }

  static key(parts) {
    return createHash('sha1').update(JSON.stringify(parts)).digest('hex');
  }

  get(key) {
    const entry = this.entries.get(key);
    if (!entry) return null;
    // Refresh recency.
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry.value;
  }

  set(key, value, size) {
    if (!Number.isFinite(size) || size > this.maxBytes) return;
    const previous = this.entries.get(key);
    if (previous) this.bytes -= previous.size;
    this.entries.delete(key);
    this.entries.set(key, { value, size });
    this.bytes += size;
    while (this.entries.size > this.maxEntries || this.bytes > this.maxBytes) {
      const [oldestKey, oldest] = this.entries.entries().next().value;
      this.entries.delete(oldestKey);
      this.bytes -= oldest.size;
    }
  }

  clear() {
    this.entries.clear();
    this.bytes = 0;
  }
}

module.exports = { RenderCache };
