import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

function run(t, entries, folders) {
  const root = mkdtempSync(join(tmpdir(), 'marketplace-'));
  t.after(() => rmSync(root, { recursive: true }));
  for (const dir of ['.claude-plugin', 'plugins', 'site']) mkdirSync(join(root, dir));
  writeFileSync(join(root, '.claude-plugin', 'marketplace.json'), JSON.stringify({ name: 'm', plugins: entries }));
  for (const [folder, name] of Object.entries(folders)) {
    const dir = join(root, 'plugins', folder, '.claude-plugin');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'plugin.json'), JSON.stringify({ name, version: '0.1.0', description: 'd' }));
  }
  const result = spawnSync(process.execPath, [join(import.meta.dirname, 'build-index.mjs'), root], { encoding: 'utf8' });
  return { root, ...result };
}

const entry = { name: 'a', source: './plugins/a' };

test('writes the index for a valid marketplace', (t) => {
  const { root, status } = run(t, [entry], { a: 'a' });
  assert.equal(status, 0);
  const index = JSON.parse(readFileSync(join(root, 'site', 'plugins.json'), 'utf8'));
  assert.deepEqual(index, { marketplace: 'm', plugins: [{ name: 'a', version: '0.1.0', description: 'd' }] });
});

for (const [title, entries, folders, message] of [
  ['a missing folder', [entry], {}, /does not exist/],
  ['a name mismatch', [entry], { a: 'b' }, /different name/],
  ['an unlisted plugin', [entry], { a: 'a', b: 'b' }, /not listed/],
]) {
  test(`fails on ${title}`, (t) => {
    const { status, stderr } = run(t, entries, folders);
    assert.equal(status, 1);
    assert.match(stderr, message);
  });
}
