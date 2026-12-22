import { createContext, use, useLayoutEffect, useRef, useState } from 'react';
import { installCommand, repo, totals } from './catalog.js';
import { search } from './search.js';

export const AppContext = createContext();
export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const kind = (type) => ({ '--kind': `var(--${type})` });

export const Heading = ({ children }) => <h1 tabIndex={-1}>{children}</h1>;
export const Badge = ({ type, children = type }) => <span className="badge" style={type && kind(type)}>{children}</span>;
export const Dot = ({ type }) => <span className="dot" style={kind(type)} />;

// A link inside the site: changes the page without a reload.
export function Link({ href, ...props }) {
  const { open } = use(AppContext);
  return (
    <a
      {...props} href={href}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // a new tab or a download
        event.preventDefault();
        open(href);
      }}
    />
  );
}

export function BackLink() {
  const { params } = use(AppContext);
  return params.size
    ? <Link className="back" href={`?${params}`}>← Back to results</Link>
    : <Link className="back" href="./">← Home</Link>;
}

export function CopyButton({ command, className = 'button', children = 'Copy install' }) {
  const { copy } = use(AppContext);
  return <button className={className} onClick={() => copy(command)}>{children}</button>;
}

export function Install({ plugin }) {
  const { catalog } = use(AppContext);
  const command = installCommand(catalog, plugin);
  return (
    <div className="row" style={{ margin: '22px 0 8px' }}>
      <div className="terminal">{command}</div>
      <CopyButton command={command} className="button main" />
    </div>
  );
}

export function Safety({ plugin }) {
  const { catalog } = use(AppContext);
  const { hooks, mcpServers, hasDependencies } = totals(catalog, plugin);
  const parts = [hooks && plural(hooks, 'hook'), mcpServers && plural(mcpServers, 'MCP server')].filter(Boolean);
  const suffix = hasDependencies ? ', dependencies included' : '';
  return parts.length
    ? <p className="warn">⚠ Has {parts.join(' and ')}{suffix}</p>
    : <p className="dim">✓ No hooks or MCP servers{suffix}</p>;
}

export function Card({ item, snippet }) {
  const { catalog } = use(AppContext);
  const { plugin, type, name, invocation, description, href } = item;
  return (
    <li className="card">
      <div>
        <div className="row between"><Badge type={type} /><span className="mono dim">v{plugin.version}</span></div>
        <h2><Link href={href}>{name}</Link></h2>
        {invocation && <span className="mono dim">{invocation}</span>}
        <p className="dim description">{description}</p>
        {snippet && <p className="snippet">{snippet.path}: …{snippet.before}<mark>{snippet.match}</mark>{snippet.after}…</p>}
        <Safety plugin={plugin} />
      </div>
      <footer className="row between">
        <span className="dim">{type === 'plugin' ? plugin.author : `in ${plugin.name}`}</span>
        <span className="row" style={{ gap: 6 }}>
          <CopyButton command={installCommand(catalog, plugin)} />
          <Link className="button main" href={href} aria-label={`Open ${name}`}>Open</Link>
        </span>
      </footer>
    </li>
  );
}

export const ReleaseList = ({ releases }) => (
  <ul className="list">
    {releases.map(({ plugin, version, date, summary }) => (
      <li key={`${plugin} ${version} ${date}`}>
        <Link className="box row" href={`#${plugin}`} style={{ gap: '4px 14px' }}>
          <Badge type="plugin">v{version}</Badge>
          <span style={{ flex: '1 1 200px' }}><b>{plugin}</b><br /><span className="dim">{summary}</span></span>
          <span className="mono dim">{date}</span>
        </Link>
      </li>
    ))}
  </ul>
);

export const FileList = ({ plugin, files }) => (
  <section className="narrow">
    <h2>Files</h2>
    <div className="list">
      {files.map(({ path, text }, position) => (
        <details className="box" open={position === 0} key={path}>
          <summary>{path}</summary>
          <div>
            <a href={`${repo}/blob/main/${encodeURI(`${plugin.path}/${path}`)}`}>View on GitHub ↗</a>
            <pre tabIndex={0}>{text}</pre>
          </div>
        </details>
      ))}
    </div>
  </section>
);

// The dialog behind Ctrl K. It is open for as long as it is on the page.
export function Jump({ onClose }) {
  const { catalog } = use(AppContext);
  const [query, setQuery] = useState('');
  const dialog = useRef();
  const found = search(catalog.indexed, query).slice(0, 8);

  useLayoutEffect(() => {
    const { current } = dialog;
    current.showModal();
    return () => current.close(); // gives the focus back
  }, []);

  function onKeyDown(event) {
    const stops = [...dialog.current.querySelectorAll('input, a')];
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      stops.at((stops.indexOf(document.activeElement) + step) % stops.length).focus();
    } else if (event.key === 'Enter' && event.target === stops[0]) stops[1]?.click();
  }

  return (
    <dialog
      ref={dialog} aria-label="Jump to a plugin, skill or agent" onClose={onClose} onKeyDown={onKeyDown}
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      <input
        type="search" maxLength={200} autoComplete="off" aria-label="Name" placeholder="Jump to…"
        value={query} onChange={(event) => setQuery(event.target.value)}
      />
      <div id="jump-results">
        {found.map(({ item }) => (
          <Link href={item.href} key={item.href}>
            <Dot type={item.type} />
            <span>{item.name}{item.type !== 'plugin' && <span className="dim"> · {item.plugin.name}</span>}</span>
            <span className="mono dim">{item.type}</span>
          </Link>
        ))}
        {!found.length && <p className="dim" style={{ padding: 20, textAlign: 'center' }}>Nothing found</p>}
      </div>
    </dialog>
  );
}
