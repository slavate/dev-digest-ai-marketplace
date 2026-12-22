# Contributing

## Change a plugin

1. Edit the files in `plugins/<name>/`. Follow the [plugin guidelines](docs/PLUGIN-GUIDELINES.md).
2. Raise `version` in its `plugin.json`. Without this, installed users never get the change. See [releases](docs/RELEASES.md).
3. Update the plugin's `README.md` if its components changed.
4. Run the checks and open a pull request.

## Add a plugin

1. Create `plugins/<name>/.claude-plugin/plugin.json` and `plugins/<name>/README.md`. Copy an existing plugin as a start.
2. Add an entry with the same `name` to `.claude-plugin/marketplace.json`.
3. Add a row to the table in `README.md` and to the [cost baseline](docs/COST-BASELINE.md).

## Run the checks

You need Node.js 22 or later and Claude Code.

```shell
node --test scripts/build-index.test.mjs
node scripts/build-index.mjs
claude plugin validate --strict .
claude plugin validate --strict plugins/<name>
```

## Try it in Claude Code

```shell
claude --plugin-dir plugins/<name>
```

Before the first release of a plugin, also install it from the marketplace:

```shell
claude plugin marketplace add ./
claude plugin install <name>@dev-digest
```
