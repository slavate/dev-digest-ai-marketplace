# sdd-engineering

Spec-driven development: agree on a written spec first, then let agents plan it, build it and prove that it is done.

**Install this if** you want every requirement to have a number, a test and a verdict.

## Install

```shell
claude plugin marketplace add slavate/dev-digest-ai-marketplace
claude plugin install sdd-engineering@dev-digest
```

This installs three more plugins that it depends on:

| Plugin | What it is used for |
| --- | --- |
| [engineering-paved-path](../engineering-paved-path/) | Skills for the plan and the code |
| [research-tools](../research-tools/) | `researcher` looks up facts for the spec and the plan |
| [architecture-review](../architecture-review/) | `architecture-reviewer` checks the code in `run-plan` |

## How it works

```mermaid
flowchart TD
  request([Your request]) --> spec[spec-creator]
  spec <-->|questions and answers| you([You])
  spec -.->|facts| research[researcher]
  spec --> approve{You approve<br/>the spec}
  approve --> planner[implementation-planner]
  planner --> commit{You commit<br/>the plan}
  commit --> implementer

  subgraph run["/sdd-engineering:run-plan"]
    implementer[implementer<br/>code and tests] --> arch[architecture-reviewer]
    arch --> checks[full checks]
    checks --> verifier[plan-verifier]
    arch -.->|fixes| implementer
    checks -.->|fixes| implementer
    verifier -.->|fixes| implementer
  end

  verifier --> pr([You review, commit<br/>and open the PR])
  pr --> retro["/sdd-engineering:workflow-retro"]
```

You decide at two points: the spec and the plan. Between them and the pull request, the agents work on their own and stop when they need you.

| Component | Role | Writes |
| --- | --- | --- |
| `spec-creator` | Finds gaps in the request, asks you, then writes the spec | The spec, as a draft |
| `implementation-planner` | Turns an approved spec into ordered tasks. Refuses a draft | Nothing, it returns the plan |
| `implementer` | Does the tasks and writes a test for each criterion | Code and tests |
| `plan-verifier` | Checks every item of the spec and the plan against the code | Nothing, it returns a verdict |
| `/sdd-engineering:run-plan` | Runs the implementer, the reviews and the fixes | Reports in `.sdd/` |
| `/sdd-engineering:workflow-retro` | Shows what a run cost and what to improve | One file in `docs/retro/ledger/` |
| `/sdd-engineering:engineering-insights` | Keeps the lessons a project's code does not show. Claude also uses it by itself | Lines in `INSIGHTS.md`. Asks before it creates a file |

## Set up your project

The agents know nothing about your project, so tell them once. Add this section to `AGENTS.md` or `CLAUDE.md` in the root and change the values:

```markdown
## Project profile
- Modules: apps/api — backend, apps/web — frontend, packages/contracts — shared
- Checks: apps/api — `npm run typecheck -w api` · `npm test -w api` · `npx vitest run <file>`; apps/web — `npm run typecheck -w web` · `npm test -w web` · `npx vitest run <file>`
- Full checks: the same, plus `npm run test:integration` and `npm run build`
- Architecture: docs/architecture.md · check: `npm run arch:check`
- Forbidden paths: apps/api/src/db/migrations, .env
- Specs: specs/
```

| Line | Meaning |
| --- | --- |
| Modules | Each folder and its role: backend, frontend, shared or other |
| Checks | For each module: typecheck, all tests, one test file |
| Full checks | Slower checks that run once, before the final verification |
| Architecture | Documents with your rules, and the command that checks them, or `none` |
| Forbidden paths | What the agents must not touch |
| Specs | The folder for specs and plans |

Without this section, `run-plan` works the values out from your project and asks you about the rest.

If a module has no tests or typecheck, write `none` for that command. The agents do not guess one: they skip the check and say so. A criterion that only a test can prove then ends as `UNVERIFIED`, so the final verdict is `INCOMPLETE`, not `PASS`.

## Example: from an idea to a pull request

**1. Write the spec.**

```
@agent-sdd-engineering:spec-creator Date: 2026-03-14. Users want to export their orders to a file from the order list page.
```

It returns numbered questions with recommended answers. It may also list facts to look up. Ask Claude to run a `researcher` for each one. Then send the answers:

```
Run spec-creator again with "## Answers": Q1 → A, Q2 → only paid orders, P1 → skip.
```

It writes `specs/2026-03-14-order-export.md` with the ID `SPEC-01`. Read it. When it is right:

```
Run spec-creator: the user approved SPEC-01.
```

**2. Plan it.**

```
@agent-sdd-engineering:implementation-planner Plan specs/2026-03-14-order-export.md
```

Save the plan next to the spec as `specs/2026-03-14-order-export.plan.md` and commit both. `run-plan` does not start without a committed plan.

**3. Build it,** on a branch.

```
/sdd-engineering:run-plan SPEC-01
```

At the end you get a summary: the verdict of each step, what was set aside and what is left for you.

**4. Finish.** Review the code, commit it, open the pull request, and set `Status: implemented` in the spec.

**5. Learn from it** (optional).

```
/sdd-engineering:workflow-retro SPEC-01 --deep
```

For a small change, skip the spec: give the request to `implementation-planner`, commit the plan, and run `run-plan` with the path of the plan.

## How criteria are tracked

Every criterion has an ID that stays the same from the spec to the verdict:

| ID | What it is | Example |
| --- | --- | --- |
| `AC-n` | Acceptance criterion | WHEN the user selects Export, the page shall download a CSV file |
| `EC-n` | Edge case | IF there are no orders, THEN the file shall have only the header line |
| `NFR-n` | Measurable quality | The export of 10,000 orders shall take less than 5 seconds |

The implementer puts the ID in the name of the test (`AC-1: downloads a CSV file`), and `plan-verifier` finds the test by it. The verdict is `PASS` only if every item is proven. Anything that cannot be checked automatically is marked `UNVERIFIED`, never as passed.

## When it stops

| Message | What to do |
| --- | --- |
| `Spec Not Approved` | Read the spec and approve it through `spec-creator` |
| `Requirements without a criterion` from `spec-creator` | The spec stays a draft. Answer the question or accept the proposed criterion, run `spec-creator` again with `## Answers`, then approve the spec |
| "commit the plan first" | Commit the `.plan.md` file |
| `BLOCKED` from the implementer | The plan misses something. Run `implementation-planner` again with the report |
| "no way to run the checks" | No check command was found. Add it to the project profile, or write `none` |
| The same findings twice in a row | Choose: fix by hand, plan again, or accept them |
| An agent type is not found | A plugin it depends on is missing or disabled. Run `claude plugin install sdd-engineering@dev-digest` again |

## Good to know

- **Permissions.** Claude Code asks you before the implementer edits a file or runs a command. To approve edits in advance, use the "accept edits" mode.
- **Git.** The agents are told not to commit, push or change branches, but nothing blocks it technically. Work on a branch.
- **Cost.** A run starts several agents and uses many tokens. `workflow-retro` shows how many. `spec-creator` uses Opus, the others use Sonnet.
- **Files.** Reports go to `.sdd/`, which git ignores by itself. Delete the folder when you do not need them.
- **Session transcripts.** `workflow-retro --deep` reads the transcripts of your Claude Code sessions in this project, on your machine. It needs Node.js 22 or later.
- **Versions.** The minimum version of Claude Code is in [COMPATIBILITY.md](COMPATIBILITY.md).
- The plugin has no hooks or MCP servers. `researcher` sends search queries to the web when a question needs it.

Changes are in the [changelog](CHANGELOG.md).
