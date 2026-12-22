# Releases

Each plugin has its own version in `plugins/<name>/.claude-plugin/plugin.json`. Do not set `version` in `marketplace.json`.

Claude Code installs an update only when the version changes. CI fails if files in a plugin changed and its version did not.

The site shows the title of the pull request that raises a version under "What's new", so write it for users.

## Choose the version

| Change | Raise |
| --- | --- |
| A skill, agent or option is removed or renamed | major |
| A new skill, agent, hook or MCP server | minor |
| A fix or a text change | patch |

While a plugin is at `0.x`, a breaking change raises the minor version.

## Release

1. Merge the change, with the new version, to `main`. Users can get it from this moment.
2. Optional: tag the release. Tags are needed only when another plugin depends on a version range of this one.

   ```shell
   claude plugin tag plugins/<name> --push
   ```

   This creates the tag `<name>--v<version>`.

## Undo a release

Revert the change and raise the version again. Users who already updated do not get the old files back under the old version.
