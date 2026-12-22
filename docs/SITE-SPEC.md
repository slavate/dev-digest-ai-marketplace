# Site specification

A static site where a user describes what they need, finds the matching plugin, skill or agent, sees what it does to their machine, and copies the install command.

## How it works

1. `scripts/build-index.mjs` reads the marketplace, every file in the plugins, the cost baseline and the git history, and writes `site/public/plugins.json`. The file is generated, so it is not committed.
2. The site is a React app, built with Vite into static files in `site/dist/`. The folder is not committed.
3. In the browser, the app loads `plugins.json` once. Search and filters then need no server.
4. `.github/workflows/pages.yml` runs steps 1 and 2 on every push to `main` and publishes `site/dist/` to GitHub Pages.

GitHub Pages has no backend. The site therefore has no accounts and does not know what users search for. It keeps only the choice of light or dark mode, in the browser.

### Code

| File in `site/` | Content |
| --- | --- |
| `index.html` | The page that is shown until the catalog loads, and when it cannot load |
| `src/main.jsx` | Loads the catalog and starts React |
| `src/App.jsx` | Header, address, and which screen to show |
| `src/screens.jsx`, `src/parts.jsx` | The screens and the components they share |
| `src/catalog.js`, `src/search.js` | Data, filters, matching and ranking. No React and no access to the page, so that Node can test them |
| `src/theme.js`, `src/styles.css` | Light and dark mode, and all styles |

## The index

### Cards

| Card | Source | Name on the card |
| --- | --- | --- |
| Plugin | `.claude-plugin/plugin.json` | `<plugin>` |
| Skill | `skills/<dir>/SKILL.md` | `/<plugin>:<dir>` |
| Agent | `agents/**/*.md` | `@agent-<plugin>:<file>` |
| Command | `commands/**/*.md` | `/<plugin>:<file>` |
| Hooks | `hooks/hooks.json`, one card per plugin | `<plugin> hooks` |
| MCP server | `.mcp.json`, one card per server | server name |

- `name` in the frontmatter of a skill or agent replaces the last part of its name. A subfolder of `agents/` or `commands/` adds a part: `commands/db/migrate.md` is `/<plugin>:db:migrate`.
- A skill with `user-invocable: false` shows its name without the slash and the note "Claude uses this by itself".

### Text

Every text file in a plugin folder is indexed. It belongs to the component whose file or folder it is in, so a match in `skills/x/references/a.md` finds skill `x`. All other files, such as `README.md` and `scripts/`, belong to the plugin card. Binary files are skipped.

`docs/`, `CONTRIBUTING.md` and the other files outside `plugins/` are not indexed. They are for plugin authors.

### The build fails when

- one of the current checks fails (missing folder, different name, unlisted plugin);
- a skill, agent or command has no `description`, or the script cannot read it. The script reads one-line, quoted and block (`>`, `|`) values;
- a plugin has no row in `docs/COST-BASELINE.md`;
- a plugin depends on a plugin from another marketplace;
- a symlink in a plugin leads out of this repository, or to nothing;
- a plugin has a component that the site cannot show. These are a component key such as `hooks` or `mcpServers` in `plugin.json` or `marketplace.json`, a `SKILL.md` in the plugin root, `.lsp.json`, `bin/`, `monitors/`, `workflows/`, `output-styles/`, `themes/` and `modules` in `hooks.json`.

These rules keep the safety line on the cards honest. When a plugin first needs such a component, add it to the site in the same pull request.

## Features

### Search

- Results update while the user types. Case and punctuation do not matter.
- Common words are ignored: "I need a skill for reviewing architecture" searches for `reviewing` and `architecture`. If a query has only common words, they are searched as typed.
- A query word matches a word that starts with it: `arch` finds `architecture`. The endings `-ing`, `-ed`, `-es` and `-s` of a query word are ignored, so `reviewing` finds `reviews`. A word of four or more letters in the text also matches a longer query word that starts with it: `formatter` finds `format`.
- A card is a result if at least one query word matches. Cards that match more of the query words come first. Among equals, a match in the name counts more than one in the description, and the description and topics more than the other text. Remaining ties are in alphabetical order.
- With no query, all cards are shown, plugins first.
- The content and the search are in English only.

### Screens

| Screen | Address | Content |
| --- | --- | --- |
| Home | `./` | Search field, topics, number of components of each type, the five latest releases |
| Results | `?q=…&type=…&tag=…&author=…&sort=…` | Filters, sorting and cards |
| Plugin | `#<plugin>` | Install command, safety line, token cost, components, dependencies, files, releases |
| Component | `#<plugin>/<type>/<id>` | Install command, safety line, tools, files. For hooks, exactly what each one runs |
| What's new | `#/whats-new` | All releases |
| Getting started | `#/getting-started` | How to add the marketplace, install and update |

- Every search and page can be shared by its address. A page opened from the results keeps the search in its address, so **Back to results** and the browser's Back button both work.
- Typing does not add steps to the browser history.
- `Ctrl K` or `⌘K` opens a dialog that jumps to a plugin or component.

### Filters

- Type, topic and author. The topics of a plugin are its `category` in `marketplace.json` and its `keywords` in `plugin.json`. A component has the topics and author of its plugin.
- Several values of one filter mean "any of them". Different filters must all match.
- The author filter is hidden while all plugins have the same author. On a phone the filters start folded.

### Card

- Type, name, how to call it, description, and the plugin it belongs to, with the plugin's version.
- For a match outside the name and description, a short piece of the matching text with the file name.
- The safety line: "Has 2 hooks and 1 MCP server" or "No hooks or MCP servers". It is on every card, because installing one skill installs its whole plugin and the plugins it depends on, and it counts all of them. A skill with `hooks` in its frontmatter counts as one hook.
- **Copy install** copies the install command of the plugin. If the browser does not allow it, the command is shown.

The token cost also includes the dependencies. Files are shown as plain text, each with a link to it on GitHub.

### What's new

Releases of all plugins, newest first: date, plugin, version and what changed.

- A release is a commit on `main` that changes `version` in a `plugin.json`. The first one is shown as "New plugin".
- The text is the first line of the commit message. For a GitHub merge commit it is the pull request title, which GitHub puts in the body.
- The page links to GitHub's feed of all commits, for those who use a feed reader.
- If there is no full git history, the section is left out and the build prints a warning. It does not fail.

### Suggest a skill

A link, "Not what you need? Suggest a skill", is below the results, and is the main action when there are none. It opens a new GitHub issue with the title `Skill request: <query>`. Nothing is sent until the user submits the issue on GitHub, and they need a GitHub account.

## Requirements

- React and Vite. Add another package only when the code it replaces is larger than a few lines: every package runs in CI and has to be kept up to date. The app has no router or state library, because the address and `useState` are enough.
- No requests to other sites.
- Text from the repository and the URL is rendered as text. `dangerouslySetInnerHTML` is not used.
- CI installs the exact versions from `package-lock.json`, without install scripts, in a job that cannot publish the site.
- Works in Chrome 123, Firefox 120, Safari 17.5 and later.
- Works on a phone, with a keyboard and a screen reader, and in light and dark mode. The number of results is announced, and focus stays in the search field while the user types.
- Shows a message if the index does not load. The command that adds the marketplace and the link to the repository work without it.
- Stays small: users clone the whole repository when they add the marketplace, so `node_modules/` and `dist/` are never committed. If `plugins.json` grows over 1 MB compressed, move the full texts to a second file that loads after the page.

## Design

Dark and light mode follow the system until the user switches with the button in the header. The design uses IBM Plex if it is installed, and system fonts otherwise, because web fonts would be an external request.

## Done when

1. In a test marketplace with every card type, each component has a card with the right name, install command and safety line.
2. "I need a skill for reviewing architecture" puts a skill with both words in its description above one that has them only in its text.
3. A word that is only in `references/` finds the skill and shows the piece of text.
4. Opening a copied search or page address shows the same search or page.
5. A query with no results offers an issue with that query in the title, also when it contains `&`, `#` or quotes.
6. `<img src=x onerror=…>` in a description, a file or `?q=` is shown as text.
7. Each case in "The build fails when" has a test, and the message names the plugin and the file.
8. "What's new" is correct for a direct commit, a squash merge and a merge commit, and is left out without git history.
9. The page works with only a keyboard and at a width of 320 px.

## Not in version 1

| Idea | Why not now |
| --- | --- |
| Choose several plugins and get a `settings.json` for a team | Planned for version 2 |
| Search in other languages | English is enough for now |
| Search by meaning, not words | The model is tens of megabytes. Reconsider if word search fails on real queries |
| AI chat | An API key on a static site is public |
| Ratings, comments, analytics | They need an external service |

## Preview

```shell
cd site
npm ci
npm run dev
```
