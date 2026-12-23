# Compatibility

**Claude Code 2.1.110 or later.** It is the first version that installs the dependencies declared in `plugin.json`, and this plugin does not work without them. The other features that the skills and agents use are older.

The same minimum is in `engines` in `plugin.json`. Claude Code reads that field from version 2.1.323, so an older version does not warn you.

Some actions need more:

| Action | Needs |
| --- | --- |
| `/sdd-engineering:workflow-retro --deep` | Node.js 22 |
| Install from a local clone of the marketplace, with dependency versions taken from its tags | Claude Code 2.1.196 |
| Maintainers: tag a release with `claude plugin tag` | Claude Code 2.1.118 |
| Maintainers: run the evals with `claude plugin eval` | Claude Code 2.1.269 |

The versions come from the [Claude Code changelog](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md). Installation was tested on 2.1.355, not on the oldest version.

## Dependencies

| Plugin | Version |
| --- | --- |
| `engineering-paved-path` | `^1.0.0` |
| `research-tools` | `^1.0.0` |
| `architecture-review` | `^1.0.0` |

If you use a newer Claude Code feature in this plugin, add it here and raise the minimum version, also in `plugin.json`.
