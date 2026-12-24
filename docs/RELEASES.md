# Releases

Each plugin has its own version in `plugins/<name>/.claude-plugin/plugin.json`. Do not set `version` in `marketplace.json`.

Claude Code installs an update only when the version changes. CI fails if files in a plugin changed and its version did not.

The site shows the title of the pull request that raises a version under "What's new", so write it for users.

## Choose the version

| Change | Raise |
| --- | --- |
| A skill, agent or option is removed or renamed | major |
| A new skill, agent, hook or MCP server, or a new backward-compatible rule in an existing one | minor |
| A fix or a text change | patch |

While a plugin is at `0.x`, a breaking change raises the minor version.

## Release

1. Merge the change, with the new version, to `main`. Users can get it from this moment.
2. Tag the release. Plugins here depend on version ranges of each other, and Claude Code resolves a range through these tags. Tag a dependency before the plugins that use it.

   ```shell
   claude plugin tag plugins/<name> --push
   ```

   This creates the tag `<name>--v<version>`.

## Dependencies

| Plugin | Depends on |
| --- | --- |
| `architecture-review` | `engineering-paved-path` `^1.0.0` |
| `sdd-engineering` | `engineering-paved-path`, `research-tools` and `architecture-review`, each `^1.0.0` |

Before you release a new major version of a plugin, check the plugins that depend on it, change their range and release them too. Until then they stay on the old version, or are disabled if it is not available.

## Changelog

Each plugin has a `CHANGELOG.md`. Add a section with the version, the date and the changes in the same pull request that raises the version. Newest first.

## Undo a release

Revert the change and raise the version again. Users who already updated do not get the old files back under the old version.
