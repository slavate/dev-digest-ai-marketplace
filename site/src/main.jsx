import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';
import { createCatalog, repo } from './catalog.js';
import { restoreTheme } from './theme.js';

restoreTheme();
try {
  const response = await fetch('plugins.json');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const catalog = createCatalog(await response.json());
  createRoot(document.getElementById('root')).render(<App catalog={catalog} />);
} catch (error) {
  // The page in index.html stays, with the command that adds the marketplace.
  console.error(error);
  document.getElementById('loading').textContent = `Could not load the catalog. See ${repo}`;
}
