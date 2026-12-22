// Checks what `claude plugin validate` does not, then writes site/public/plugins.json for the site.
// Usage: node scripts/build-index.mjs [repo-root]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { join, normalize, sep } from 'node:path';

const root = realpathSync(process.argv[2] ?? join(import.meta.dirname, '..'));
const readJson = (...path) => JSON.parse(readFileSync(join(root, ...path), 'utf8'));

// The site cannot show these yet. Hiding them would make its "No hooks or MCP servers" line false.
const unsupportedKeys = [
  'skills', 'commands', 'agents', 'hooks', 'mcpServers', 'lspServers', 'outputStyles',
  'workflows', 'themes', 'monitors', 'channels', 'experimental',
];
const unsupportedPaths = ['SKILL.md', '.lsp.json', 'bin', 'monitors', 'workflows', 'output-styles', 'themes'];

const marketplace = readJson('.claude-plugin', 'marketplace.json');
const costs = existsSync(join(root, 'docs', 'COST-BASELINE.md'))
  ? readFileSync(join(root, 'docs', 'COST-BASELINE.md'), 'utf8').split('\n').map((row) => row.split('|').map((cell) => cell.trim()))
  : [];
const errors = [];
const plugins = [];
const listed = new Set();

// Returns the text files under a folder as { path, text }, with paths relative to it.
function readTexts(plugin, base, folder = '', parents = []) {
  const real = realpathSync(join(base, folder));
  if (parents.includes(real)) return []; // a symlink to a parent folder
  return readdirSync(real).sort().flatMap((entry) => {
    const path = folder ? `${folder}/${entry}` : entry;
    const target = existsSync(join(base, path)) && realpathSync(join(base, path));
    if (!target || !target.startsWith(root + sep)) {
      errors.push(`${plugin}: ${path} links to a file outside this repository, or to nothing`);
      return [];
    }
    if (statSync(target).isDirectory()) return readTexts(plugin, base, path, [...parents, real]);
    const content = readFileSync(target);
    return content.includes(0) ? [] : [{ path, text: content.toString('utf8') }];
  });
}

// shortcut: reads one-line, quoted and block values and flat lists, use a YAML parser if a plugin needs more
function parseFrontmatter(text) {
  const fields = {};
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  for (const [, key, value] of block.matchAll(/^([\w-]+):(.*(?:\r?\n(?:[ \t]+.*|- .*|[ \t]*(?=\r?\n)))*)/gm)) {
    const [first, ...rest] = value.split('\n').map((line) => line.trim());
    const joined = [first, ...rest].filter(Boolean).join(' ');
    if (/^[>|][+-]?\d?[+-]?$/.test(first)) fields[key] = rest.filter(Boolean).join(' ');
    else if (!first && rest[0]?.startsWith('- ')) fields[key] = rest.map((line) => line.replace(/^- /, '')).join(', ');
    else if (joined.startsWith('"')) fields[key] = JSON.parse(joined.replace(/"\s+#.*$/, '"'));
    else if (joined.startsWith("'")) fields[key] = joined.replace(/'\s+#.*$/, "'").slice(1, -1).replaceAll("''", "'");
    else fields[key] = joined.replace(/(^|\s)#.*$/, '');
  }
  return fields;
}

// "Read, Bash(git add *)", "Read Grep" and "[Read, Grep]" are all valid lists of tools.
const parseTools = (value = '') => value.replace(/^\[|\]$/g, '').match(/[^\s,("']+(\([^)]*\))?/g) ?? [];

function readComponents(plugin, files) {
  const components = [];
  let hooks = 0;
  const take = (matches) => files.filter((file) => matches(file.path) && (file.taken = true));

  const addMarkdown = (type, id, file, ownFiles, invocation) => {
    let fields = {};
    try {
      fields = parseFrontmatter(file.text);
    } catch {
      // reported below, as a description that cannot be read
    }
    if (!fields.description) errors.push(`${plugin}: ${file.path} has no description, or it cannot be read`);
    const parts = id.split('/');
    if (fields.name && type !== 'command') parts[parts.length - 1] = fields.name;
    if ('hooks' in fields && type === 'skill') hooks += 1;
    const hidden = type === 'skill' && /^(false|no|off|0)$/i.test(fields['user-invocable'] ?? '');
    components.push({
      type,
      id,
      name: parts.at(-1),
      invocation: hidden ? '' : invocation(parts.join(':')),
      description: fields.description,
      tools: parseTools(fields['allowed-tools'] ?? fields.tools),
      files: ownFiles,
    });
  };

  for (const file of files.filter(({ path }) => /^skills\/[^/]+\/SKILL\.md$/.test(path))) {
    const folder = file.path.slice(0, -'SKILL.md'.length);
    const own = take((path) => path.startsWith(folder));
    own.sort((a, b) => (b === file) - (a === file)); // SKILL.md first
    addMarkdown('skill', folder.split('/')[1], file, own, (name) => `/${plugin}:${name}`);
  }
  for (const [type, folder, prefix] of [['agent', 'agents/', '@agent-'], ['command', 'commands/', '/']]) {
    for (const file of take((path) => path.startsWith(folder) && path.endsWith('.md'))) {
      const id = file.path.slice(folder.length, -'.md'.length);
      addMarkdown(type, id, file, [file], (name) => `${prefix}${plugin}:${name}`);
    }
  }

  const parse = (file) => {
    try {
      return JSON.parse(file.text);
    } catch (error) {
      errors.push(`${plugin}: ${file.path} is not valid JSON: ${error.message}`);
    }
  };

  const hooksFile = files.find(({ path }) => path === 'hooks/hooks.json');
  const hooksConfig = hooksFile && parse(hooksFile);
  if (hooksConfig?.modules) errors.push(`${plugin}: hooks/hooks.json has "modules", which the site cannot show yet`);
  if (hooksConfig) {
    const handlers = Object.entries(hooksConfig.hooks ?? {}).flatMap(([event, groups]) =>
      groups.flatMap((group) => group.hooks.map(({ type, ...handler }) => ({
        event,
        matcher: group.matcher ?? '',
        type,
        runs: handler.command
          ? [handler.command, ...(handler.args ?? [])].join(' ')
          : handler.url ?? handler.prompt ?? JSON.stringify(handler),
      }))));
    hooks += handlers.length;
    components.push({
      type: 'hook',
      id: 'hooks',
      name: `${plugin} hooks`,
      invocation: '',
      description: `Runs by itself on ${[...new Set(handlers.map(({ event }) => event))].join(', ')}`,
      tools: [],
      handlers,
      files: take((path) => path.startsWith('hooks/')),
    });
  }

  const mcpFile = files.find(({ path }) => path === '.mcp.json');
  const mcpConfig = mcpFile && parse(mcpFile);
  const servers = Object.entries(mcpConfig?.mcpServers ?? mcpConfig ?? {});
  if (mcpFile) mcpFile.taken = true;
  for (const [name, server] of servers) {
    components.push({
      type: 'mcp',
      id: name,
      name,
      invocation: '',
      description: server.url ? `Connects to ${server.url}` : `Runs ${[server.command, ...(server.args ?? [])].join(' ')}`,
      tools: [],
      files: [{ path: '.mcp.json', text: JSON.stringify({ [name]: server }, null, 2) }],
    });
  }
  return { components, hooks, mcpServers: servers.length };
}

for (const entry of marketplace.plugins) {
  const { name, source, category } = entry;
  // shortcut: only plugins stored in this repo, extend when an entry uses a github or git-subdir source
  if (typeof source !== 'string') {
    errors.push(`${name}: source must be a relative path`);
    continue;
  }
  const manifestPath = join(source, '.claude-plugin', 'plugin.json');
  if (!existsSync(join(root, manifestPath))) {
    errors.push(`${name}: ${manifestPath} does not exist`);
    continue;
  }
  const manifest = readJson(manifestPath);
  if (manifest.name !== name) errors.push(`${name}: plugin.json has a different name, "${manifest.name}"`);
  listed.add(normalize(source));

  for (const [file, object] of [['plugin.json', manifest], ['marketplace.json', entry]]) {
    for (const key of unsupportedKeys.filter((key) => key in object)) {
      errors.push(`${name}: ${file} has "${key}", which the site cannot show yet`);
    }
  }
  for (const path of unsupportedPaths.filter((path) => existsSync(join(root, source, path)))) {
    errors.push(`${name}: the site cannot show ${path} yet`);
  }

  const cost = costs.find((cells) => cells[1] === name);
  const tokens = Number(cost?.[3].replaceAll(',', '') || NaN);
  if (Number.isNaN(tokens)) errors.push(`${name}: docs/COST-BASELINE.md has no token cost for it`);

  const files = readTexts(name, join(root, source));
  const { components, hooks, mcpServers } = readComponents(name, files);
  plugins.push({
    name,
    path: normalize(source).split(sep).join('/'),
    category,
    version: manifest.version,
    description: manifest.description,
    author: manifest.author?.name,
    keywords: manifest.keywords ?? [],
    requires: manifest.engines?.['claude-code'],
    dependencies: (manifest.dependencies ?? []).map((dependency) => dependency.name ?? dependency),
    tokens,
    tokensVersion: cost?.[2],
    hooks,
    mcpServers,
    components,
    files: files.filter((file) => !file.taken).map(({ path, text }) => ({ path, text })),
  });
}

for (const entry of readdirSync(join(root, 'plugins'), { withFileTypes: true })) {
  if (entry.isDirectory() && !listed.has(join('plugins', entry.name))) {
    errors.push(`plugins/${entry.name}: not listed in marketplace.json`);
  }
}

for (const { name, dependencies } of plugins) {
  for (const dependency of dependencies.filter((one) => !plugins.some((plugin) => plugin.name === one))) {
    errors.push(`${name}: depends on "${dependency}", which is not in this marketplace, so the site cannot show what it runs`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

// A release is a commit on the main line that changes `version` in a plugin.json.
function readReleases() {
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  if (git('rev-parse', '--is-shallow-repository').trim() === 'true') throw new Error('the git history is not complete');
  return plugins.flatMap(({ name, path }) => {
    const manifest = `./${path}/.claude-plugin/plugin.json`;
    let previous;
    return git('log', '--first-parent', '--reverse', '--format=%H%x1f%ct%x1f%cs%x1f%s%x1f%b%x1e', '--', manifest)
      .split('\x1e').map((entry) => entry.trim()).filter(Boolean)
      .flatMap((entry) => {
        const [hash, time, date, subject, body] = entry.split('\x1f');
        let version;
        try {
          version = JSON.parse(git('show', `${hash}:${manifest}`)).version;
        } catch {
          return []; // the file was deleted or broken in this commit
        }
        if (!version || version === previous) return [];
        const summary = previous === undefined ? 'New plugin'
          : /^Merge pull request #\d+/.test(subject) && body ? body.split('\n')[0] : subject;
        previous = version;
        return [{ plugin: name, version, date, summary, time: Number(time) }];
      })
      .reverse(); // keeps two releases of the same second in order
  }).sort((a, b) => b.time - a.time).map(({ time, ...release }) => release);
}

let releases = [];
try {
  releases = readReleases();
} catch (error) {
  console.warn(`"What's new" is left out: ${error.message.trim()}`);
}

for (const plugin of plugins) {
  for (const { files } of plugin.components) for (const file of files) delete file.taken;
}
mkdirSync(join(root, 'site', 'public'), { recursive: true });
writeFileSync(
  join(root, 'site', 'public', 'plugins.json'),
  JSON.stringify({ marketplace: marketplace.name, releases, plugins }, null, 2) + '\n',
);
console.log(`Indexed ${plugins.length} plugins and ${plugins.flatMap(({ components }) => components).length} components`);
