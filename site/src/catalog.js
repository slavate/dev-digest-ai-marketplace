// The data of the site and the questions the screens ask about it. No access to the page, so that Node can test it.
import { index, search } from './search.js';

export const repo = 'https://github.com/slavate/dev-digest-ai-marketplace';
export const types = { plugin: 'Plugins', skill: 'Skills', agent: 'Agents', command: 'Commands', hook: 'Hooks', mcp: 'MCP servers' };

// How each filter in the address reads its values from an item.
export const filters = {
  type: (item) => [item.type],
  tag: (item) => item.plugin.tags,
  author: (item) => [item.plugin.author],
};

export function createCatalog({ marketplace, releases, plugins: data }) {
  const order = Object.keys(types);
  const plugins = data.map((plugin) => ({ ...plugin, tags: [...new Set([plugin.category, ...plugin.keywords].filter(Boolean))] }));
  const items = plugins.flatMap((plugin) => [
    {
      ...plugin,
      type: 'plugin',
      files: plugin.files.toSorted((a, b) => (b.path === 'README.md') - (a.path === 'README.md')),
      keywords: plugin.tags,
      plugin,
      href: `#${encodeURI(plugin.name)}`,
    },
    ...plugin.components.map((component) => ({
      ...component, plugin, href: `#${encodeURI(`${plugin.name}/${component.type}/${component.id}`)}`,
    })),
  ]).sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type) || a.name.localeCompare(b.name));
  const unique = (values) => [...new Set(values.filter(Boolean))].sort();

  return {
    marketplace,
    releases,
    plugins,
    items,
    indexed: index(items),
    tags: unique(plugins.flatMap(({ tags }) => tags)),
    authors: unique(plugins.map(({ author }) => author)),
  };
}

export const installCommand = ({ marketplace }, plugin) => `claude plugin install ${plugin.name}@${marketplace}`;

// Installing a plugin also installs its dependencies, so their hooks, servers and tokens count too.
export function totals({ plugins }, plugin) {
  const installed = new Set([plugin]);
  for (const { dependencies } of installed) { // a Set also visits what is added on the way
    for (const other of plugins) if (dependencies.includes(other.name)) installed.add(other);
  }
  const sum = (key) => [...installed].reduce((total, one) => total + one[key], 0);
  return { hooks: sum('hooks'), mcpServers: sum('mcpServers'), tokens: sum('tokens'), hasDependencies: installed.size > 1 };
}

// Returns [{ item, snippet? }] for the query, filters and order in the address.
export function findItems({ indexed, releases }, params) {
  const found = search(indexed, params.get('q') ?? '').filter(({ item }) => Object.entries(filters).every(([key, read]) =>
    !params.has(key) || read(item).some((value) => params.getAll(key).includes(value))));
  const age = ({ item }) => releases.findIndex(({ plugin }) => plugin === item.plugin.name);
  if (params.get('sort') === 'name') found.sort((a, b) => a.item.name.localeCompare(b.item.name));
  if (params.get('sort') === 'updated') found.sort((a, b) => age(a) - age(b));
  return found;
}
