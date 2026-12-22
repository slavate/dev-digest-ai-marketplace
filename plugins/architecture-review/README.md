# architecture-review

An agent that checks your changes against the architecture rules of your project.

**Install this if** you want to catch a broken layer or a wrong import before the pull request.

[sdd-engineering](../sdd-engineering/) uses this agent and installs the plugin for you.

## Install

```shell
claude plugin marketplace add slavate/dev-digest-ai-marketplace
claude plugin install architecture-review@dev-digest
```

This also installs [engineering-paved-path](../engineering-paved-path/). The agent takes its rules from two of its skills, `onion-architecture` and `frontend-ui-architecture`, and does not work without them.

## Agent: `architecture-reviewer`

It looks only at boundaries: which layer a file belongs to and what it may import. It does not review style, bugs, security or tests.

| Rules | Checked when | Examples |
| --- | --- | --- |
| `ON-*` | The backend has layers | SQL in a route, a service that knows about HTTP, one module that uses the repository of another |
| `FE-*` | The frontend uses React or Next.js | A route that imports from another route, `fetch` in a component |
| `PR-*` | Your project documents its own rules | Whatever your `AGENTS.md`, `CLAUDE.md` or architecture decisions say |

Your own rules win over the built-in ones. If you use a different architecture, the rules that do not fit are marked `N/A`.

## How to use

After a change, on your branch:

```
@agent-architecture-review:architecture-reviewer Review my changes against main.
```

You can narrow it down:

```
@agent-architecture-review:architecture-reviewer Base: 3f2a91c. Focus: re-check ON-1 in src/modules/orders.
```

## What you get

- **A verdict:** `PASS`, `FAIL`, or `INCOMPLETE` if something could not be checked.
- **A checklist** with a result for every rule.
- **Findings** with the exact line and a one-line direction for the fix. Only problems that your change introduced fail the review. Older ones in the same files are listed separately.

## Make it fit your project

The agent works without any setup, but it guesses less if your `AGENTS.md` or `CLAUDE.md` has this section:

```markdown
## Project profile
- Modules: apps/api — backend, apps/web — frontend
- Architecture: docs/architecture.md · check: `npm run arch:check`
- Forbidden paths: apps/api/src/db/migrations
```

If you have an architecture check, such as dependency-cruiser, the agent runs it and trusts it more than its own search. To add one, see the `onion-architecture` skill, which has a ready config.

## Good to know

- The agent has no tools for editing files. It runs `git` and your architecture check, and does not install anything.
- The plugin has no hooks or MCP servers and sends no data to external services.

Changes are in the [changelog](CHANGELOG.md).
