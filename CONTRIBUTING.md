# Contributing

## Change a plugin

1. Edit the files in `plugins/<name>/`. Follow the [plugin guidelines](docs/PLUGIN-GUIDELINES.md).
2. Raise `version` in its `plugin.json`. Without this, installed users never get the change. See [releases](docs/RELEASES.md).
3. Add the change to the plugin's `CHANGELOG.md`, and update its `README.md` if its components changed.
4. Run the checks and open a pull request.

## Add a plugin

1. Create `plugins/<name>/.claude-plugin/plugin.json`, `plugins/<name>/README.md` and `plugins/<name>/CHANGELOG.md`. Copy an existing plugin as a start.
2. Add an entry with the same `name` to `.claude-plugin/marketplace.json`.
3. Add a row to the table in `README.md` and to the [cost baseline](docs/COST-BASELINE.md).

## Run the checks

You need Node.js 22 or later and Claude Code.

```shell
node --test scripts/build-index.test.mjs
node scripts/build-index.mjs
node --test plugins/*/skills/*/scripts/*.test.mjs
claude plugin validate --strict .
claude plugin validate --strict plugins/<name>
```

## Try it in Claude Code

```shell
claude --plugin-dir plugins/<name>
```

A plugin does not load without its dependencies. Add `--plugin-dir` for each of them.

## Run the evals

`sdd-engineering` has one eval for each agent. They start real agents and use your tokens, so CI does not run them. Run them from the root of the repository after you change an agent:

```shell
claude plugin eval . --eval-dir plugins/sdd-engineering/evals --scaffold --allow-tools Bash Write Edit --ablation none --no-publish
```

## Before the first release

Before the first release of a plugin, also install it from the marketplace:

```shell
claude plugin marketplace add ./
claude plugin install <name>@dev-digest
```
