# Cost baseline

Every enabled plugin adds the names and descriptions of its skills, agents and commands to every session. This is its always-on cost. The body of a skill is loaded only when the skill runs.

| Plugin | Version | Always-on tokens | Measured |
| --- | --- | --- | --- |
| engineering-paved-path | 1.0.0 | 1,408 | 2026-12-22 |
| research-tools | 1.0.0 | 111 | 2026-12-22 |
| architecture-review | 1.0.0 | 167 | 2026-12-22 |
| sdd-engineering | 1.0.0 | 1,011 | 2026-12-22 |

The numbers are estimates from Claude Code 2.1.355, without dependencies. With them, `sdd-engineering` costs about 2,700 tokens and `architecture-review` about 1,600.

## Measure

```shell
claude --plugin-dir plugins/<name> plugin details <name>
```

If the plugin has dependencies, add `--plugin-dir` for each of them.

Measure again when you add a component or change a `description`, and update the table in the same pull request. If the number grows, explain why in the pull request. The usual fix is a shorter `description`.
