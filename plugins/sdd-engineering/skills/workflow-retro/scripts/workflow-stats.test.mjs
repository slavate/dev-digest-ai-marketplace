// Run: node --test plugins/sdd-engineering/skills/workflow-retro/scripts/workflow-stats.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { costOf, duplicateReads, maxTurnsOf, packHit, parseTranscript } from './workflow-stats.mjs';

const line = (o) => JSON.stringify(o);
const usage = {
  input_tokens: 1, cache_creation_input_tokens: 10, cache_read_input_tokens: 100, output_tokens: 5,
  cache_creation: { ephemeral_5m_input_tokens: 6, ephemeral_1h_input_tokens: 4 },
};
const assistant = (id, ts, content) => line({ type: 'assistant', timestamp: ts, message: { id, model: 'x', usage, content } });
const fixture = [
  line({ type: 'user', timestamp: '2026-12-06T10:00:00Z', message: { content: 'do the thing' } }),
  // one API response split over two lines repeating the same usage → counted once
  assistant('m1', '2026-12-06T10:00:05Z', [{ type: 'tool_use', name: 'Read', input: { file_path: '/r/a.ts' } }]),
  assistant('m1', '2026-12-06T10:00:06Z', [{ type: 'tool_use', name: 'Read', input: { file_path: '/r/a.ts' } }]),
  line({ type: 'user', timestamp: '2026-12-06T10:00:07Z', message: { content: [{ type: 'tool_result', is_error: true, content: 'boom' }] } }),
  assistant('m2', '2026-12-06T10:00:09Z', [{ type: 'tool_use', name: 'SubagentHandback', input: { message: '# Report' } }]),
  line({ type: 'user', timestamp: '2026-12-06T10:00:10Z', message: { content: [{ type: 'text', text: '<system-reminder>hand back</system-reminder>' }] } }),
  // resumed run: turn counter restarts
  line({ type: 'user', timestamp: '2026-12-06T10:05:00Z', message: { content: [{ type: 'text', text: 'phase 2' }] } }),
  assistant('m3', '2026-12-06T10:05:05Z', []),
  'not json',
].join('\n');

test('dedupes usage by message id, splits cache TTLs, tracks per-run turns, tools, errors, prompts, reports', () => {
  const a = parseTranscript(fixture, 'planner');
  assert.equal(a.turns, 3);
  assert.equal(a.maxRunTurns, 2);
  assert.deepEqual(a.tok, { input: 3, cache_write_5m: 18, cache_write_1h: 12, cache_read: 300, output: 15 });
  assert.deepEqual(a.tools, { Read: 2, SubagentHandback: 1 });
  assert.deepEqual(a.errors, ['boom']);
  assert.deepEqual(a.prompts, ['do the thing', 'phase 2']);
  assert.deepEqual(a.reports, ['# Report']);
  assert.equal(a.start, '2026-12-06T10:00:00Z');
  assert.equal(a.end, '2026-12-06T10:05:05Z');
});

test('takes the last message as the report when there is no handback tool', () => {
  const text = [
    line({ type: 'user', message: { content: 'go' } }),
    assistant('m1', '2026-12-06T10:00:05Z', [{ type: 'text', text: 'Looking.' }, { type: 'tool_use', name: 'Read', input: {} }]),
    assistant('m2', '2026-12-06T10:00:06Z', [{ type: 'text', text: '# Report 1' }]),
    line({ type: 'user', message: { content: 'again' } }),
    assistant('m3', '2026-12-06T10:00:07Z', [{ type: 'text', text: '# Report 2' }]),
  ].join('\n');
  assert.deepEqual(parseTranscript(text, 'planner').reports, ['# Report 1', '# Report 2']);
  assert.deepEqual(parseTranscript(text, 'main').reports, []);
});

test('costOf prices every token kind and returns null for an unpriced model', () => {
  const byModel = { x: { input: 1e6, cache_write_5m: 1e6, cache_write_1h: 1e6, cache_read: 1e6, output: 1e6 } };
  const p = { input: 4, cache_write_5m: 5, cache_write_1h: 8, cache_read: 0.2, output: 20 };
  assert.equal(costOf(byModel, { x: p }).toFixed(2), '37.20');
  assert.equal(costOf(byModel, {}), null);
});

test('packHit is the share of read files named in the pack', () => {
  assert.equal(packHit({ '/r/a.ts': 1, '/r/b.ts': 2 }, 'see a.ts:10-20', '/r'), 0.5);
  assert.equal(packHit({}, 'x', '/r'), null);
});

test('duplicateReads flags cross-actor and repeated reads only', () => {
  const dups = duplicateReads([
    { label: 'main', reads: { '/a.ts': 1, '/solo.ts': 1 } },
    { label: 'planner', reads: { '/a.ts': 1, '/again.ts': 2 } },
  ]);
  assert.deepEqual(Object.fromEntries(dups), { '/a.ts': ['main', 'planner'], '/again.ts': ['planner×2'] });
});

test('maxTurnsOf finds project agents and plugin agents, in a checkout and in the plugin cache', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'retro-'));
  t.after(() => rmSync(root, { recursive: true }));
  const agent = (dir, name, turns) => {
    mkdirSync(join(root, dir, 'agents'), { recursive: true });
    writeFileSync(join(root, dir, 'agents', `${name}.md`), `---\nname: ${name}\nmaxTurns: ${turns}\n---\n`);
  };
  agent('.claude', 'local-agent', 11);
  agent('plugins/arch', 'reviewer', 22);
  agent('cache/arch/1.0.0', 'reviewer', 33);
  assert.equal(maxTurnsOf('local-agent', root), 11);
  assert.equal(maxTurnsOf('arch:reviewer', root, join(root, 'plugins', 'sdd')), 22);
  assert.equal(maxTurnsOf('arch:reviewer', root, join(root, 'cache', 'sdd', '1.0.0')), 33);
  assert.equal(maxTurnsOf('arch:missing', root, join(root, 'plugins', 'sdd')), null);
  assert.equal(maxTurnsOf('gone:reviewer', root, join(root, 'plugins', 'sdd')), null);
});

test('finds the transcripts in CLAUDE_CONFIG_DIR', (t) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'retro-')));
  t.after(() => rmSync(root, { recursive: true }));
  const dir = join(root, 'config', 'projects', root.replace(/[^a-zA-Z0-9]/g, '-'));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 's1.jsonl'), fixture);
  const script = fileURLToPath(new URL('./workflow-stats.mjs', import.meta.url));
  const env = { ...process.env, CLAUDE_CONFIG_DIR: join(root, 'config') };
  assert.match(execFileSync(process.execPath, [script], { cwd: root, env, encoding: 'utf8' }), /main/);
});
