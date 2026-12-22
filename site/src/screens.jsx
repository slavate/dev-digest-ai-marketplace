import { use, useState } from 'react';
import { filters, repo, totals, types } from './catalog.js';
import {
  AppContext, BackLink, Badge, Card, CopyButton, Dot, FileList, Heading, Install, Link, plural, ReleaseList, Safety,
} from './parts.jsx';

export function Home({ onQuery }) {
  const { catalog: { items, releases, tags } } = use(AppContext);
  return (
    <>
      <div className="hero">
        <div className="mono eyebrow">Claude Code plugins · skills · agents</div>
        <Heading>Find what you need and install it with one copy-paste</Heading>
        <p className="dim">Search the names, descriptions and full text of everything in the marketplace.</p>
        <div className="field">
          <input
            type="search" maxLength={200} autoComplete="off" aria-label="Describe what you need"
            placeholder="Describe what you need, e.g. “a skill for reviewing architecture”" value="" onChange={onQuery}
          />
        </div>
        <div className="row">
          {tags.slice(0, 7).map((tag) => <Link className="chip" href={`?${new URLSearchParams({ tag })}`} key={tag}>#{tag}</Link>)}
        </div>
      </div>
      <div className="stats">
        {Object.entries(types).map(([type, label]) => (
          <Link className="box" href={`?type=${type}`} key={type}>
            <b>{items.filter((item) => item.type === type).length}</b>
            <span className="row dim" style={{ gap: 7 }}><Dot type={type} />{label}</span>
          </Link>
        ))}
      </div>
      {releases.length > 0 && (
        <section>
          <div className="row between" style={{ marginBottom: 12 }}>
            <h2>What’s new</h2><Link href="#/whats-new">All releases →</Link>
          </div>
          <ReleaseList releases={releases.slice(0, 5)} />
        </section>
      )}
    </>
  );
}

function Filters() {
  const { catalog: { items, tags, authors }, params, setSearch } = use(AppContext);
  // On a phone the filters start folded, so that the results are on the first screen.
  const [open] = useState(() => matchMedia('(min-width: 761px)').matches);
  const active = Object.keys(filters).reduce((sum, key) => sum + params.getAll(key).length, 0);

  const toggle = (key, value) => setSearch((next) => {
    const values = next.getAll(key);
    next.delete(key);
    for (const one of values.includes(value) ? values.filter((other) => other !== value) : [...values, value]) next.append(key, one);
  });
  const button = (key, value, props) => (
    <button
      id={`${key}-${value}`} key={value} aria-pressed={params.getAll(key).includes(value)} onClick={() => toggle(key, value)} {...props}
    />
  );
  const counted = (key, value, label, before) => button(key, value, {
    className: 'facet',
    children: (
      <>
        {before}<span>{label}</span>
        <span className="mono dim">{items.filter((item) => filters[key](item).includes(value)).length}</span>
      </>
    ),
  });

  return (
    <aside aria-label="Filters">
      <details open={open}>
        <summary>Filters{active > 0 && ` (${active})`}</summary>
        <h3>Type</h3>
        <div className="facets">{Object.entries(types).map(([type, label]) => counted('type', type, label, <Dot type={type} />))}</div>
        <h3>Topic</h3>
        <div className="row" style={{ gap: 6 }}>{tags.map((tag) => button('tag', tag, { className: 'chip', children: tag }))}</div>
        {authors.length > 1 && (
          <>
            <h3>Author</h3>
            <div className="facets">{authors.map((author) => counted('author', author, author))}</div>
          </>
        )}
        <Reset>Reset</Reset>
      </details>
    </aside>
  );
}

function Reset({ children }) {
  const { setSearch } = use(AppContext);
  return (
    <button
      className="button"
      onClick={() => setSearch((next) => {
        for (const key of [...next.keys()]) next.delete(key);
        next.set('q', '');
      })}
    >
      {children}
    </button>
  );
}

function SuggestLink(props) {
  const { params } = use(AppContext);
  const title = `Skill request: ${(params.get('q') ?? '').trim()}`;
  return <a {...props} href={`${repo}/issues/new?${new URLSearchParams({ title })}`} />;
}

export function Results({ found }) {
  const { params, setSearch } = use(AppContext);
  const text = (params.get('q') ?? '').trim();
  return (
    <div className="search">
      <Filters />
      <section>
        <div className="row between">
          <div>
            <Heading>{text ? `Results for “${text}”` : 'Browse the catalog'}</Heading>
            <p className="dim">{plural(found.length, 'result')}</p>
          </div>
          <label className="row dim">
            Sort by
            <select
              id="sort" className="button" value={params.get('sort') ?? 'relevance'}
              onChange={(event) => setSearch((next) => next.set('sort', event.target.value))}
            >
              <option value="relevance">Relevance</option>
              <option value="name">Name</option>
              <option value="updated">Recently updated</option>
            </select>
          </label>
        </div>
        {found.length ? (
          <>
            <ul className="cards">{found.map(({ item, snippet }) => <Card item={item} snippet={snippet} key={item.href} />)}</ul>
            <p className="dim">Not what you need? <SuggestLink>Suggest a skill ↗</SuggestLink></p>
          </>
        ) : (
          <div className="empty" style={{ marginTop: 18 }}>
            <h2>Nothing found</h2>
            <p className="dim">Try other words or remove the filters. The catalog is in English.</p>
            <div className="row" style={{ justifyContent: 'center' }}>
              <SuggestLink className="button main">Suggest this skill ↗</SuggestLink>
              <Reset>Show everything</Reset>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export function PluginPage({ item: { plugin, files } }) {
  const { catalog } = use(AppContext);
  const releases = catalog.releases.filter((release) => release.plugin === plugin.name);
  const { hooks, mcpServers, tokens, hasDependencies } = totals(catalog, plugin);
  const groups = Object.entries(types)
    .map(([type, label]) => ({ type, label, items: catalog.items.filter((item) => item.type === type && item.plugin === plugin) }))
    .filter(({ type, items }) => type !== 'plugin' && items.length);
  return (
    <>
      <div className="narrow">
        <BackLink />
        <div className="row">
          <Heading>{plugin.name}</Heading>
          <Badge type="plugin">v{plugin.version}</Badge>
          {plugin.requires && <Badge>Claude Code {plugin.requires}</Badge>}
        </div>
        <p className="dim" style={{ margin: '8px 0' }}>{plugin.description}</p>
        <p className="mono dim">{[plugin.author, releases[0] && `updated ${releases[0].date}`].filter(Boolean).join(' · ')}</p>
        <Install plugin={plugin} />
        <p className="dim">First time here? <Link href="#/getting-started">Add the marketplace first.</Link></p>
        <div className="box" style={{ marginTop: 20 }}>
          <Safety plugin={plugin} />
          {hooks + mcpServers > 0 && (
            <p className="dim">Hooks and MCP servers run with your permissions, outside the Claude Code sandbox. Read them before you install.</p>
          )}
          <p className="dim">
            Adds about {plural(tokens, 'token')} to every session ({hasDependencies ? 'dependencies included' : `measured at v${plugin.tokensVersion}`})
          </p>
        </div>
      </div>
      <section className="narrow">
        <h2>Components</h2>
        {!groups.length && <p className="dim">None yet.</p>}
        {groups.map(({ type, label, items }) => (
          <div key={type}>
            <h3 className="row dim"><Dot type={type} />{label} ({items.length})</h3>
            <ul className="grid">
              {items.map(({ name, invocation, description, href }) => (
                <li key={href}>
                  <Link className="box" href={href} style={{ display: 'block', height: '100%' }}>
                    <b>{name}</b>
                    {invocation && <div className="mono dim">{invocation}</div>}
                    <div className="dim description">{description}</div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      {plugin.dependencies.length > 0 && (
        <section className="narrow">
          <h2>Also installs</h2>
          <div className="row">{plugin.dependencies.map((name) => <Link className="button" href={`#${name}`} key={name}>{name}</Link>)}</div>
        </section>
      )}
      <FileList plugin={plugin} files={files} />
      {releases.length > 0 && (
        <section className="narrow">
          <h2>Releases</h2>
          <ul className="list">
            {releases.map(({ version, date, summary }) => (
              <li className="box" key={`${version} ${date}`}>
                <div className="row"><Badge type="plugin">v{version}</Badge><span className="mono dim">{date}</span></div>
                <p className="dim">{summary}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export function ComponentPage({ item: { type, name, invocation, description, tools, handlers, files, plugin } }) {
  return (
    <>
      <div className="narrow">
        <BackLink />
        <div className="row"><Badge type={type} /><Heading>{name}</Heading>{invocation && <Badge>{invocation}</Badge>}</div>
        <p className="dim" style={{ margin: '8px 0' }}>{description}</p>
        <p className="dim">Part of <Link href={`#${plugin.name}`}>{plugin.name}</Link> v{plugin.version}. Installing it installs the whole plugin.</p>
        {type === 'skill' && !invocation && <p className="dim">Claude uses this skill by itself. You cannot run it by name.</p>}
        <Install plugin={plugin} />
        <Safety plugin={plugin} />
      </div>
      {tools.length > 0 && (
        <section className="narrow">
          <h2>Tools</h2>
          <div className="row">{tools.map((tool) => <Badge key={tool}>{tool}</Badge>)}</div>
        </section>
      )}
      {handlers && (
        <section className="narrow">
          <h2>What runs</h2>
          <ul className="list">
            {handlers.map(({ event, matcher, type: how, runs }, position) => (
              <li className="box" key={position}>
                <div className="row"><b>{event}</b>{matcher && <Badge>{matcher}</Badge>}<span className="dim">{how}</span></div>
                <pre>{runs}</pre>
              </li>
            ))}
          </ul>
        </section>
      )}
      <FileList plugin={plugin} files={files} />
    </>
  );
}

export function WhatsNew() {
  const { catalog: { releases } } = use(AppContext);
  return (
    <div className="narrow">
      <BackLink />
      <div className="row between" style={{ marginBottom: 22 }}>
        <Heading>What’s new</Heading>
        <a className="button" href={`${repo}/commits/main.atom`}>Feed of all changes ↗</a>
      </div>
      {releases.length ? <ReleaseList releases={releases} /> : <p className="dim">No releases to show.</p>}
    </div>
  );
}

export function GettingStarted() {
  const { catalog: { marketplace, plugins } } = use(AppContext);
  const example = `${plugins[0]?.name ?? '<plugin>'}@${marketplace}`;
  const steps = [
    ['Add the marketplace', 'Tells Claude Code where to find these plugins.', ['claude plugin marketplace add slavate/dev-digest-ai-marketplace']],
    ['Install a plugin', 'The page of each plugin has its command.', [`claude plugin install ${example}`]],
    ['Update', 'The first command refreshes the list of plugins. The second updates one installed plugin.',
      [`claude plugin marketplace update ${marketplace}`, `claude plugin update ${example}`]],
  ];
  return (
    <div className="narrow">
      <BackLink />
      <Heading>Getting started</Heading>
      <p className="dim" style={{ margin: '8px 0 28px' }}>Add the marketplace once, then install the plugins you need. Run the commands in a terminal.</p>
      <ol className="list" style={{ gap: 22 }}>
        {steps.map(([title, text, commands], position) => (
          <li className="step" key={title}>
            <span aria-hidden="true">{position + 1}</span>
            <div>
              <h2>{title}</h2>
              <p className="dim">{text}</p>
              {commands.map((command) => (
                <div className="row" key={command}><div className="terminal">{command}</div><CopyButton command={command}>Copy</CopyButton></div>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export const NotFound = () => (
  <div className="empty">
    <Heading>This page does not exist</Heading>
    <p className="dim">The plugin or component may have been renamed or removed.</p>
    <Link className="button main" href="?q=">Browse the catalog</Link>
  </div>
);
