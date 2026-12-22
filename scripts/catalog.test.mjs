import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCatalog, findItems, totals } from '../site/src/catalog.js';

const plugin = (name, more) => ({
  name, description: '', category: 'tools', keywords: [], dependencies: [], author: 'x',
  tokens: 10, hooks: 0, mcpServers: 0, files: [], components: [], ...more,
});
const skill = (id) => ({ type: 'skill', id, name: id, description: 'Does work', files: [] });
const catalog = createCatalog({
  marketplace: 'm',
  releases: [{ plugin: 'c' }, { plugin: 'a' }, { plugin: 'b' }],
  plugins: [
    plugin('a', { dependencies: ['b'], keywords: ['react'], components: [skill('zoom'), skill('edit')] }),
    plugin('b', { dependencies: ['c', 'a'], hooks: 2, category: 'data' }),
    plugin('c', { mcpServers: 1, author: 'y' }),
  ],
});
const names = (address) => findItems(catalog, new URLSearchParams(address)).map(({ item }) => item.name);

test('counts dependencies of dependencies once, also when they form a circle', () => {
  assert.deepEqual(totals(catalog, catalog.plugins[0]), { hooks: 2, mcpServers: 1, tokens: 30, hasDependencies: true });
  assert.deepEqual(totals(catalog, catalog.plugins[2]), { hooks: 0, mcpServers: 1, tokens: 10, hasDependencies: false });
});

test('lists plugins first when there is no query', () => {
  assert.deepEqual(names('q='), ['a', 'b', 'c', 'edit', 'zoom']);
});

test('filters: any value of one filter, all of the different filters', () => {
  assert.deepEqual(names('tag=react&tag=data'), ['a', 'b', 'edit', 'zoom']);
  assert.deepEqual(names('tag=react&type=skill'), ['edit', 'zoom']);
  assert.deepEqual(names('author=y'), ['c']);
  assert.deepEqual(names('type=unknown'), []);
  assert.deepEqual(names('q=work&type=plugin'), []);
});

test('sorts by name and by the latest release', () => {
  assert.deepEqual(names('sort=name'), ['a', 'b', 'c', 'edit', 'zoom']);
  assert.deepEqual(names('sort=updated'), ['c', 'a', 'edit', 'zoom', 'b']);
});
