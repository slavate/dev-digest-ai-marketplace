import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

const entry = { name: 'a', source: './plugins/a' };
const manifest = { name: 'a', version: '0.1.0', description: 'd' };
const costs = '| a | 0.1.0 | 1,200 | 2026-01-01 |\n| b | 0.1.0 | 5 | 2026-01-01 |\n';

function write(root, files) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), typeof content === 'object' && !Buffer.isBuffer(content) ? JSON.stringify(content) : content);
  }
}

// A marketplace with the plugin "a" in a temporary folder. `files` adds files or replaces them.
function setUp(t, files = {}, entries = [entry]) {
  const root = mkdtempSync(join(tmpdir(), 'marketplace-'));
  t.after(() => rmSync(root, { recursive: true }));
  write(root, {
    '.claude-plugin/marketplace.json': { name: 'm', plugins: entries },
    'docs/COST-BASELINE.md': costs,
    'plugins/a/.claude-plugin/plugin.json': manifest,
    ...files,
  });
  return root;
}

function build(root) {
  const { status, stderr } = spawnSync(process.execPath, [join(import.meta.dirname, 'build-index.mjs'), root], { encoding: 'utf8' });
  return { status, stderr, index: status === 0 && JSON.parse(readFileSync(join(root, 'site', 'public', 'plugins.json'), 'utf8')) };
}

test('writes the index for a plugin without components', (t) => {
  const { status, stderr, index } = build(setUp(t, { 'plugins/a/README.md': 'Hello' }));
  assert.equal(status, 0, stderr);
  assert.match(stderr, /What's new/); // there is no git history
  assert.deepEqual(index, {
    marketplace: 'm',
    releases: [],
    plugins: [{
      name: 'a', path: 'plugins/a', version: '0.1.0', description: 'd', keywords: [], dependencies: [],
      tokens: 1200, tokensVersion: '0.1.0', hooks: 0, mcpServers: 0, components: [],
      files: [
        { path: '.claude-plugin/plugin.json', text: JSON.stringify(manifest) },
        { path: 'README.md', text: 'Hello' },
      ],
    }],
  });
});

test('finds every type of component and the files that belong to it', (t) => {
  const { status, stderr, index } = build(setUp(t, {
    'plugins/a/skills/x/SKILL.md': '---\nname: y\ndescription: >-\n  Two\n  lines\nallowed-tools: Read Bash(git add *)\nhooks:\n  Stop: []\n---\nBody',
    'plugins/a/skills/x/references/more.md': 'More',
    'plugins/a/skills/x/logo.png': Buffer.from([1, 0, 2]),
    'plugins/a/skills/quiet/SKILL.md': "---\ndescription: 'It''s quiet'\nuser-invocable: false\n---\n",
    'plugins/a/agents/review/safe.md': '---\ndescription: "Safe: yes"\ntools:\n  - Read\n  - Grep\n---\n',
    'plugins/a/commands/db/migrate.md': '---\r\ndescription: Migrate # now\r\n---\r\n',
    'plugins/a/hooks/hooks.json': { hooks: { Stop: [{ matcher: 'x', hooks: [{ type: 'command', command: 'run.sh', args: ['-v'] }] }] } },
    'plugins/a/hooks/run.sh': 'echo',
    'plugins/a/.mcp.json': { mcpServers: { local: { command: 'npx', args: ['-y', 'p@1.0.0'] }, remote: { url: 'https://example.com' } } },
  }));
  assert.equal(status, 0, stderr);
  const [plugin] = index.plugins;
  assert.deepEqual(plugin.components.map(({ type, id, name, invocation, description, tools, files }) =>
    [type, id, name, invocation, description, tools.join('|'), files.map(({ path }) => path).join('|')]), [
    ['skill', 'quiet', 'quiet', '', "It's quiet", '', 'skills/quiet/SKILL.md'],
    ['skill', 'x', 'y', '/a:y', 'Two lines', 'Read|Bash(git add *)', 'skills/x/SKILL.md|skills/x/references/more.md'],
    ['agent', 'review/safe', 'safe', '@agent-a:review:safe', 'Safe: yes', 'Read|Grep', 'agents/review/safe.md'],
    ['command', 'db/migrate', 'migrate', '/a:db:migrate', 'Migrate', '', 'commands/db/migrate.md'],
    ['hook', 'hooks', 'a hooks', '', 'Runs by itself on Stop', '', 'hooks/hooks.json|hooks/run.sh'],
    ['mcp', 'local', 'local', '', 'Runs npx -y p@1.0.0', '', '.mcp.json'],
    ['mcp', 'remote', 'remote', '', 'Connects to https://example.com', '', '.mcp.json'],
  ]);
  assert.deepEqual(plugin.components[4].handlers, [{ event: 'Stop', matcher: 'x', type: 'command', runs: 'run.sh -v' }]);
  assert.equal(plugin.hooks, 2); // one in hooks.json, one in the skill
  assert.equal(plugin.mcpServers, 2);
  assert.deepEqual(plugin.files.map(({ path }) => path), ['.claude-plugin/plugin.json']);
});

test('follows a symlink inside the repository, also to a parent folder', (t) => {
  const root = setUp(t, { 'shared/rules.md': 'Rules' });
  symlinkSync('../../shared', join(root, 'plugins/a/shared'));
  symlinkSync('..', join(root, 'plugins/a/up'));
  symlinkSync('.', join(root, 'shared/self'));
  const { status, stderr, index } = build(root);
  assert.equal(status, 0, stderr);
  assert.ok(index.plugins[0].files.some(({ path }) => path === 'shared/rules.md'));
});

test('fails on a symlink out of the repository', (t) => {
  const root = setUp(t);
  symlinkSync(tmpdir(), join(root, 'plugins/a/out'));
  const { status, stderr } = build(root);
  assert.equal(status, 1);
  assert.match(stderr, /a: out links to a file outside/);
});

const plugin = 'plugins/a/.claude-plugin/plugin.json';
for (const [title, files, entries, message] of [
  ['a missing folder', {}, [entry, { name: 'b', source: './plugins/b' }], /^b: .*does not exist/],
  ['a name mismatch', { [plugin]: { ...manifest, name: 'z' } }, [entry], /^a: .*different name/],
  ['an unlisted plugin', { 'plugins/b/README.md': '' }, [entry], /plugins\/b: not listed/],
  ['a skill without a description', { 'plugins/a/skills/x/SKILL.md': '---\nname: x\n---\n' }, [entry], /^a: skills\/x\/SKILL.md has no description/],
  ['a description that cannot be read', { 'plugins/a/agents/x.md': '---\ndescription: "open\n---\n' }, [entry], /^a: agents\/x.md has no description/],
  ['a missing token cost', { 'docs/COST-BASELINE.md': '' }, [entry], /^a: docs\/COST-BASELINE.md/],
  ['a component key in plugin.json', { [plugin]: { ...manifest, hooks: {} } }, [entry], /^a: plugin.json has "hooks"/],
  ['a component key in marketplace.json', {}, [{ ...entry, mcpServers: {} }], /^a: marketplace.json has "mcpServers"/],
  ['a component type without support', { 'plugins/a/bin/tool': '' }, [entry], /^a: the site cannot show bin/],
  ['JavaScript hooks', { 'plugins/a/hooks/hooks.json': { modules: ['x.js'] } }, [entry], /^a: hooks\/hooks.json has "modules"/],
  ['broken JSON', { 'plugins/a/.mcp.json': '{' }, [entry], /^a: .mcp.json is not valid JSON/],
  ['a dependency from another marketplace', { [plugin]: { ...manifest, dependencies: [{ name: 'q', version: '^1.0.0' }] } }, [entry], /^a: depends on "q"/],
]) {
  test(`fails on ${title}`, (t) => {
    const { status, stderr } = build(setUp(t, files, entries));
    assert.equal(status, 1);
    assert.match(stderr, message);
  });
}

test('reads releases from direct commits, squash merges and merge commits', (t) => {
  const root = setUp(t);
  let calls = 0;
  const git = (...args) => execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], {
    stdio: 'pipe', env: { ...process.env, GIT_AUTHOR_DATE: `2026-01-0${++calls}T12:00:00Z`, GIT_COMMITTER_DATE: `2026-01-0${calls}T12:00:00Z` },
  });
  const commit = (version, ...message) => {
    write(root, { [plugin]: { ...manifest, version } });
    git('add', '.');
    git('commit', '--allow-empty', ...message.flatMap((text) => ['-m', text]));
  };
  git('init', '-b', 'main');
  commit('0.1.0', 'First');
  commit('0.2.0', 'Add a skill (#1)');
  write(root, { 'plugins/a/README.md': 'Same version' });
  commit('0.2.0', 'Not a release');
  git('checkout', '-b', 'topic');
  commit('0.3.0', 'wip');
  git('checkout', 'main');
  git('merge', '--no-ff', 'topic', '-m', 'Merge pull request #2 from x/topic', '-m', 'Add an agent');

  const { status, stderr, index } = build(root);
  assert.equal(status, 0, stderr);
  assert.deepEqual(index.releases.map(({ version, summary }) => [version, summary]), [
    ['0.3.0', 'Add an agent'],
    ['0.2.0', 'Add a skill (#1)'],
    ['0.1.0', 'New plugin'],
  ]);
  assert.equal(index.releases[2].date, '2026-01-03'); // each git call is a day later: init, add, commit
});

test('puts the newest release first when both are from the same second', (t) => {
  const root = setUp(t);
  const git = (...args) => execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], {
    stdio: 'pipe', env: { ...process.env, GIT_COMMITTER_DATE: '2026-01-01T12:00:00Z' },
  });
  git('init', '-b', 'main');
  for (const version of ['0.1.0', '0.2.0']) {
    write(root, { [plugin]: { ...manifest, version } });
    git('add', '.');
    git('commit', '-m', version);
  }
  assert.deepEqual(build(root).index.releases.map(({ version }) => version), ['0.2.0', '0.1.0']);
});
