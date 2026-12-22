import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { filters, findItems, repo } from './catalog.js';
import { AppContext, Jump, Link, plural } from './parts.jsx';
import { ComponentPage, GettingStarted, Home, NotFound, PluginPage, Results, WhatsNew } from './screens.jsx';
import { switchTheme } from './theme.js';

// ?q=…&type=…&tag=…&author=…&sort=… is a search, #plugin/type/id is a page over it.
const readAddress = () => ({ search: location.search, hash: location.hash });
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

export function App({ catalog }) {
  const [address, setAddress] = useState(readAddress);
  const [jumping, setJumping] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef();
  const field = useRef();

  const params = new URLSearchParams(address.search);
  const query = params.get('q') ?? '';
  const isSearch = !address.hash && ['q', 'sort', ...Object.keys(filters)].some((key) => params.has(key));
  const found = isSearch && findItems(catalog, params);
  const item = catalog.items.find(({ href }) => href === address.hash);

  useEffect(() => {
    const onPopState = () => setAddress(readAddress());
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setJumping((open) => !open);
      }
    };
    addEventListener('popstate', onPopState);
    addEventListener('keydown', onKeyDown);
    return () => {
      removeEventListener('popstate', onPopState);
      removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    const title = document.querySelector('h1').textContent;
    document.title = address.hash || isSearch ? `${title} · dev-digest` : 'dev-digest: Claude Code plugins';
  }, [address]);

  function open(href) {
    history.pushState(null, '', href);
    flushSync(() => {
      setAddress(readAddress());
      setJumping(false);
    });
    scrollTo(0, 0);
    document.querySelector('h1').focus();
  }

  // `change` gets a copy of the search parameters to edit.
  function setSearch(change) {
    const next = new URLSearchParams(params);
    if (!next.has('q')) next.set('q', ''); // stay in the search when the last filter is removed
    change(next);
    const search = `?${next}`;
    try {
      history[isSearch ? 'replaceState' : 'pushState'](null, '', search);
    } catch {
      // Safari allows 100 changes in 30 seconds. The page is right without this one.
    }
    setAddress({ search, hash: '' });
  }

  function onQuery({ target }) {
    flushSync(() => setSearch((next) => next.set('q', target.value)));
    if (target !== field.current) { // the large field on the home page is gone now
      field.current.focus();
      field.current.setSelectionRange(target.value.length, target.value.length);
    }
  }

  async function copy(command) {
    let message = `Copied: ${command}`;
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      message = `Could not copy. The command is: ${command}`;
    }
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 5000);
  }

  let screen;
  if (item) screen = item.type === 'plugin' ? <PluginPage key={item.href} item={item} /> : <ComponentPage key={item.href} item={item} />;
  else if (address.hash === '#/whats-new') screen = <WhatsNew />;
  else if (address.hash === '#/getting-started') screen = <GettingStarted />;
  else if (address.hash) screen = <NotFound />;
  else if (isSearch) screen = <Results found={found} />;
  else screen = <Home onQuery={onQuery} />;

  return (
    <AppContext value={{ catalog, params, open, setSearch, copy }}>
      <header>
        <Link className="brand" href="./"><span className="logo" aria-hidden="true">◆</span> dev-digest</Link>
        <div className="field" role="search">
          <input
            ref={field} id="query" type="search" maxLength={200} autoComplete="off"
            aria-label="Search the catalog" placeholder="Search the catalog…" value={query} onChange={onQuery}
          />
        </div>
        <button className="button mono" id="jump-open" aria-label="Jump to a plugin, skill or agent" onClick={() => setJumping(true)}>
          {isMac ? '⌘K' : 'Ctrl K'}
        </button>
        <button className="button" id="theme" aria-label="Switch between light and dark mode" onClick={switchTheme}>◐</button>
        <Link href="#/getting-started">Getting started</Link>
        <a href={repo}>GitHub ↗</a>
      </header>
      <main id="main">{screen}</main>
      {jumping && <Jump onClose={() => setJumping(false)} />}
      <p id="status" className="hidden" role="status">{found && plural(found.length, 'result')}</p>
      <div id="toast" role="status">{toast}</div>
    </AppContext>
  );
}
