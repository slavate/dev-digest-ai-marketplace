# Site specification

A single static page where a user describes what they need, finds the matching plugin, skill or agent, sees what it does to their machine, and copies the install command.

Status: version 1 is specified here and not built yet. Until it is, the page shows only a list of plugins.

## How it works

1. `scripts/build-index.mjs` reads the marketplace, every file in the plugins, the cost baseline and the git history, and writes `site/plugins.json`. The file is generated, so it is not committed.
2. `site/index.html` loads `plugins.json` once. Search and filters then run in the browser, using `site/search.js`.
3. `.github/workflows/pages.yml` does this on every push to `main` and publishes `site/` to GitHub Pages.

GitHub Pages has no backend. The site therefore stores nothing, has no accounts and does not know what users search for.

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

Every text file in a plugin folder is indexed. It belongs to the component whose file or folder it is in, so a match in `skills/x/references/a.md` finds skill `x`. All other files, such as `README.md` and `scripts/`, belong to the plugin card. Binary files are skipped. A symlink is followed only if its target is inside this repository.

`docs/`, `CONTRIBUTING.md` and the other files outside `plugins/` are not indexed. They are for plugin authors.

### The build fails when

- one of the current checks fails (missing folder, different name, unlisted plugin);
- a skill, agent or command has no `description`, or the script cannot read it. The script reads one-line, quoted and block (`>`, `|`) values;
- a plugin has no row in `docs/COST-BASELINE.md`;
- a plugin has a component that the site cannot show. These are a component key such as `hooks` or `mcpServers` in `plugin.json` or `marketplace.json`, a `SKILL.md` in the plugin root, `.lsp.json`, `bin/`, `monitors/`, `workflows/`, `output-styles/` and `themes/`.

The last rule keeps the safety line on the cards honest. When a plugin first needs such a component, add it to the site in the same pull request.

## Features

### Search

- Results update while the user types. Case and punctuation do not matter.
- Common words are ignored: "I need a skill for reviewing architecture" searches for `reviewing` and `architecture`. If a query has only common words, they are searched as typed.
- A query word matches a word that starts with it: `arch` finds `architecture`. A word of four or more letters in the text also matches a longer query word that starts with it: `reviewing` finds `review`.
- A card is a result if at least one query word matches. Cards that match more of the query words come first. Among equals, a match in the name counts more than one in the description, and the description more than the other text. Remaining ties are in alphabetical order.
- With no query, all cards are shown, plugins first.
- The content and the search are in English only.

### Filters and links

- Two filters: type and category. A component has the category of its plugin.
- The query and filters are kept in the URL (`?q=…&type=…&category=…`), so a search can be shared. Typing does not add steps to the browser history.
- The title of each card is a link to it (`#<plugin>/<type>/<name>`). Opening such a link shows all cards, scrolls to that card and expands it.

### Card

Always visible:

- type, name, description, and the plugin it belongs to, with the plugin's version;
- for a match outside the name and description, a short piece of the matching text with the file name;
- the safety line of the plugin: "Runs on your machine: 2 hooks, 1 MCP server" or "No hooks or MCP servers". It is on every card, because installing one skill installs its whole plugin. A skill with `hooks` in its frontmatter counts as one hook;
- the install command of the plugin, with a **Copy** button.

A plugin card also shows its token cost from the cost baseline: "Adds about 120 tokens to every session (measured at v0.2.0)".

### Preview before install

Each card expands to show:

- **Skill, agent, command**: the full text of its files, as plain text.
- **Hooks**: for each hook, the event, the matcher and exactly what it runs.
- **MCP server**: its configuration, with the command or URL.
- **Plugin**: links to the cards of its components, and the full text of its other files.

Each file has a link to it on GitHub.

### What's new

The five latest releases of all plugins, newest first: date, plugin, version and what changed. The section is hidden while a query or filter is active.

- A release is a commit on `main` that changes `version` in a `plugin.json`. The first one is shown as "New plugin".
- The text is the first line of the commit message. For a GitHub merge commit it is the pull request title, which GitHub puts in the body.
- If there is no full git history, the section is left out and the build prints a warning. It does not fail.

### Suggest a skill

A link, "Not what you need? Suggest a skill", is below the results, and is the main action when there are none. It opens a new GitHub issue with the title `Skill request: <query>`. Nothing is sent until the user submits the issue on GitHub, and they need a GitHub account.

## Requirements

- No framework, dependency, bundler or external requests.
- Text from the repository and the URL is inserted as text, never as HTML.
- Works on a phone, with a keyboard and a screen reader, and in light and dark mode. The number of results is announced, and focus stays in the search field while the user types.
- Shows a message if the index does not load. The command that adds the marketplace and the link to the repository work without it.
- Stays small: users clone the whole repository when they add the marketplace. If `plugins.json` grows over 1 MB compressed, move the full texts to a second file that loads after the page.

## Changes in the repository

| File | Change |
| --- | --- |
| `scripts/build-index.mjs` and its test | Components, texts, cost, releases and the new checks |
| `site/search.js` | New: matching and ranking, with no access to the page, so that Node can test it |
| `scripts/search.test.mjs` | New: tests on made-up components, because the plugins are still empty |
| `site/index.html` | The features above |
| `.github/workflows/pages.yml` | `fetch-depth: 0`, for "What's new" |
| `.github/workflows/validate.yml`, `CONTRIBUTING.md` | Run `node --test scripts/*.test.mjs` |
| `docs/RELEASES.md` | The pull request title is shown to users, so write it for them |
| `docs/PLUGIN-GUIDELINES.md` | The components that the site does not support yet |

Before the first deployment, the repository owner sets **Settings → Pages → Source** to **GitHub Actions**.

## Done when

1. In a test marketplace with every card type, each component has a card with the right name, install command and safety line.
2. "I need a skill for reviewing architecture" puts a skill with both words in its description above one that has them only in its text.
3. A word that is only in `references/` finds the skill and shows the piece of text.
4. Opening a copied search URL or card link shows the same search or card.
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
node scripts/build-index.mjs
python3 -m http.server --directory site
```
