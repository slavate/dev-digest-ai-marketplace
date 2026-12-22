# Cost baseline

Every enabled plugin adds the names and descriptions of its skills, agents and commands to every session. This is its always-on cost. The body of a skill is loaded only when the skill runs.

| Plugin | Version | Always-on tokens | Measured |
| --- | --- | --- | --- |
| engineering-paved-path | 0.1.0 | 0 | 2026-12-22 |
| research-tools | 0.1.0 | 0 | 2026-12-22 |
| architecture-review | 0.1.0 | 0 | 2026-12-22 |
| sdd-engineering | 0.1.0 | 0 | 2026-12-22 |

The numbers are zero because the plugins have no components yet. They are estimates from Claude Code 2.1.355.

## Measure

```shell
claude --plugin-dir plugins/<name> plugin details <name>
```

Measure again when you add a component or change a `description`, and update the table in the same pull request. If the number grows, explain why in the pull request. The usual fix is a shorter `description`.
