// Checks what `claude plugin validate` does not, then writes site/plugins.json.
// Usage: node scripts/build-index.mjs [repo-root]
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, normalize } from 'node:path';

const root = process.argv[2] ?? join(import.meta.dirname, '..');
const readJson = (...path) => JSON.parse(readFileSync(join(root, ...path), 'utf8'));

const marketplace = readJson('.claude-plugin', 'marketplace.json');
const errors = [];
const plugins = [];
const listed = new Set();

for (const { name, source, category } of marketplace.plugins) {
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
  plugins.push({ name, category, version: manifest.version, description: manifest.description });
}

for (const entry of readdirSync(join(root, 'plugins'), { withFileTypes: true })) {
  if (entry.isDirectory() && !listed.has(join('plugins', entry.name))) {
    errors.push(`plugins/${entry.name}: not listed in marketplace.json`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

writeFileSync(
  join(root, 'site', 'plugins.json'),
  JSON.stringify({ marketplace: marketplace.name, plugins }, null, 2) + '\n',
);
console.log(`Indexed ${plugins.length} plugins`);
