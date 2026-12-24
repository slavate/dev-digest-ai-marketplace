---
name: run-plan
disable-model-invocation: true
model: sonnet
argument-hint: "<SPEC-NN | plan path> [extra requirements, design paths]"
description: "Runs the implementation half of spec-driven development from an approved Development Plan: implementer runs, architecture review with fix iterations, full checks, plan verification with fix iterations. Run spec-creator and implementation-planner before it. Manual only: /sdd-engineering:run-plan SPEC-NN."
---

# run-plan: plan → code and tests → architecture fixes → checks → verification

You are the router. Subagents do the work; you pass paths, triage reports and decide the next step. The agents' rules live in their own files: do not restate or override them. Do not pass `model` to the Agent tool: each agent's frontmatter picks its model.

The agents, by the names the Agent tool needs:

- `sdd-engineering:implementer`
- `architecture-review:architecture-reviewer`
- `sdd-engineering:plan-verifier`

If one is not available, stop and tell the user which plugin to install or enable. Do not do its job yourself.

Not part of this skill (the user runs them by hand): `spec-creator`, `implementation-planner`, code and security review, commit and PR.

## Step 0: Input

`$ARGUMENTS` = a plan reference, then optional extra input.

- `SPEC-NN` → the plan is committed next to its spec: `<spec path without .md>.plan.md` (find the spec with `git grep -l 'Spec ID: SPEC-NN' -- '*.md'`). A path → that file. Missing → stop: "commit the implementation-planner's Development Plan next to the spec as `<spec>.plan.md` first".
- The plan must be committed (`git status --porcelain -- <plan>` is empty); otherwise stop: "commit the plan first, before the code it drives".
- The plan must be a `# Development Plan` with tasks. If its `**Spec:**` line names a spec, that spec's `Status:` must be `approved`; otherwise stop.
- Everything after the reference is **Extra** (requirements text, design file paths). Pass it verbatim to every implementer and plan-verifier run under `## Extra`.
- `BASE` = `git merge-base HEAD origin/<default branch>`; without a remote, the merge-base with the local default branch; on the default branch itself, `HEAD`. Pass it to every reviewer as `Base: <sha>`, so all iterations review the same range.
- `DIR` = `.sdd/SPEC-NN/` in the repo root (for a plan without a spec: `.sdd/<plan file name>/`). Reports are scratch hand-offs, not part of the change. When you create `.sdd/`, also write `.sdd/.gitignore` with the single line `*`, so git never sees the folder. Save every report below there with the Write tool, word for word: the fix files, the next iteration and the retro read it. If `DIR` already has reports from an earlier run (`impl-*.md`, `arch-*.md`), ask the user whether to continue from the last one or start over.

### Project profile

The agents know nothing about this project except what you pass them. Write `DIR/profile.md` once and pass `Profile: <path>` to every agent:

```
## Project profile
- Modules: <path — role (backend | frontend | shared | other)>, …
- Checks: <module — typecheck command · test command · command for a single test file>, …
- Full checks: <slower ones run once before verification: integration tests, build>, or "same as Checks"
- Architecture: <paths of the documents with the project's rules · command of the architecture check, or "none">
- Forbidden paths: <paths the agents must not touch>, or "none"
- Specs: <spec folder>
```

1. Copy the `## Project profile` section of the root `AGENTS.md` or `CLAUDE.md`, if there is one.
2. Fill what is missing from `$ARGUMENTS`, the plan's **Verification** and **Constraints**, the package manifests and the CI config.
3. Ask the user for anything you still cannot find, in one question. A check command is never a guess: if the user confirms that a module has no tests or typecheck, write "none" for that command and warn that criteria only a test can prove will end as UNVERIFIED.
4. If the project has no profile section, offer once, in the summary, to add this one to its `AGENTS.md` or `CLAUDE.md`.

## Step 1: Implement

Read only the plan's **Execution mode** and task-group lines; do not read the code.

- **multi-agent:** one implementer per group, prompt: `Plan: <path>`, `Profile: <path>`, `Tasks: T1–T3`, `## Extra`. Groups the plan marks parallel go in one message, each with `Parallel: yes`; dependent groups wait.
- **single-agent** or no groups: one implementer run with all tasks (not you: the router stays cheap).
- Save each report as `impl-G<n>.md`. Keep only its Status line in your context.
- **BLOCKED**, or **PARTIAL** with Deviations against the spec → stop and show the user the deviation. A plan problem goes back to implementation-planner, which the user runs by hand.

## Step 2: Fix loop (used by Steps 3–5)

One shape for every review that finds problems:

1. **Triage.** Keep only what code can fix and this branch caused: architecture `issue (blocking)` with status `introduced`; failing checks; plan-verifier `NOT MET` / `PARTIAL` rows. Set aside, never auto-fix: `suggestion (non-blocking)`, `pre-existing-*`, `UNVERIFIED` rows. They go to the final summary.
2. **Plan boundary.** If a fix needs a new file outside the plan's **Files**, a move across modules, or a contract change, it is a plan change, not a fix: stop and tell the user to re-run implementation-planner with the report path.
3. **Fix file.** Write `DIR/fix-<step>-<n>.md` (e.g. `fix-arch-1.md`):
   ```
   # Fix <step> <n>
   **Plan:** <plan path> · **Source:** <report path>
   ## Tasks
   ### F1 · <ruleId | AC-n | check> · <finding id>
   - Files: `path:line`
   - Change: <the report's fix direction, one line>
   - Acceptance: <related test or typecheck command>
   ```
4. **Run** one implementer with `Plan: <plan path>`, `Fix: <fix file>`, `Profile: <path>`, `## Extra`. Save as `impl-fix-<step>-<n>.md`.
5. **Re-review** with the same reviewer and `Base`. Compare the blocking set by `ruleId + file` (arch), command (checks) or row id (verifier):
   - empty → done;
   - smaller → next iteration;
   - same set twice in a row, or the limit is reached → stop and ask the user: fix by hand, re-plan, or accept as known debt.

## Step 3: Architecture review (limit 3 iterations)

architecture-reviewer with `Base: <sha>`, `Profile: <path>`; from iteration 2 add `Focus: re-check <ruleIds> on <files> from <previous arch report path>` (keeps the re-run short). Save `arch-<n>.md`. `FAIL` → Step 2. `INCOMPLETE` → show the user why (tool error, NOT CHECKED rules) and ask whether to continue.

## Step 4: Full checks (limit 2 iterations)

Run the profile's **Full checks** for the touched modules yourself, once per tree state, each as `set -o pipefail; <command> 2>&1 | tail -40; echo "exit $?"` (without `pipefail` you would read the exit code of `tail`). Get the tree id, three hashes (commit, changes, new files), from the repo root right after the last check. Run the commands as written: a `{ …; }` group around them makes Claude Code ask for permission:

```sh
git rev-parse HEAD
git diff HEAD --binary | git hash-object --stdin
git ls-files -o --exclude-standard -z | xargs -0 git hash-object -- | git hash-object --stdin
```

Write `DIR/checks.md`: `Tree: <the three hashes, in order>`, then per command its result (`PASS`, `FAIL exit n`, `SKIPPED <reason>`) and, for a failure, the relevant lines. Failing commands → Step 2 (Acceptance = the failing command). A command that is "none" → `SKIPPED no command`, not a failure. A failure caused by missing dependencies is not a fix: tell the user what to install.

## Step 5: Plan verification (limit 2 iterations)

plan-verifier with the plan path (it reads the spec from it), `Base: <sha>`, `Profile: <path>`, `Checks: DIR/checks.md`, `## Extra`. It reuses the stored results while the tree id matches. Save `verify-<n>.md`.

- `FAIL` → Step 2, then Step 4 again (the tree changed), then the verifier again.
- If any fix after Step 3 changed code, run architecture-reviewer once more at the end (no loop; a FAIL goes to the summary).

## Step 6: Summary

Print at most 25 lines, no re-rendered reports:

- per step: verdict, iterations, report path;
- set aside: non-blocking and pre-existing findings, UNVERIFIED rows (counts plus the report path), tests the implementer could not run;
- next steps by hand: code and security review, commit, PR, set the spec `Status: implemented` after a verifier PASS, `/sdd-engineering:engineering-insights` with the reports' "Insight candidates", `/sdd-engineering:workflow-retro`.
