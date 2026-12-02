const test = require('node:test');
const assert = require('node:assert/strict');
const { RenderCache } = require('../render-cache.cjs');

test('same parts give the same key, different values another', () => {
  assert.equal(RenderCache.key(['a', { w: 1 }]), RenderCache.key(['a', { w: 1 }]));
  assert.notEqual(RenderCache.key(['a', { w: 1 }]), RenderCache.key(['a', { w: 2 }]));
});

test('evicts the least recently used entry beyond the entry limit', () => {
  const cache = new RenderCache(2, 1000);
  cache.set('a', 1, 10);
  cache.set('b', 2, 10);
  assert.equal(cache.get('a'), 1); // a becomes most recent
  cache.set('c', 3, 10);
  assert.equal(cache.get('b'), null);
  assert.equal(cache.get('a'), 1);
  assert.equal(cache.get('c'), 3);
});

test('evicts by total size and skips oversized values', () => {
  const cache = new RenderCache(10, 100);
  cache.set('a', 1, 60);
  cache.set('b', 2, 60);
  assert.equal(cache.get('a'), null);
  assert.equal(cache.get('b'), 2);
  cache.set('big', 3, 500);
  assert.equal(cache.get('big'), null);
  assert.equal(cache.bytes, 60);
});
