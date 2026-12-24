# Changelog

Versions follow the rules in [Releases](https://github.com/slavate/dev-digest-ai-marketplace/blob/main/docs/RELEASES.md).

## 1.1.0 (2026-12-24)

- `spec-creator` does not finish a spec until every mandatory requirement has an acceptance criterion. If one is missing, the spec stays a draft, even after you approve it, and the report names the requirement.
- The spec template did not change, and approved specs stay valid.
- Added two evals: a spec with a missing criterion stays a draft, and a complete spec is approved.

## 1.0.4 (2026-12-24)

- The evals of `spec-creator` and `plan-verifier` use patterns instead of an LLM judge, which rejected correct reports. The agents did not change.

## 1.0.3 (2026-12-24)

- `plan-verifier` writes one row per claim: a planned test is judged in the row of its criterion, so reports are shorter.
- Added an eval that checks that `plan-verifier` finds a missing test.

## 1.0.2 (2026-12-24)

- `run-plan` and `plan-verifier` compute the tree id with commands that Claude Code can check, so they no longer cause a permission prompt or a refusal.
- `implementation-planner` writes paths relative to the repo root, so a committed plan works in every checkout.

## 1.0.1 (2026-12-23)

- `plugin.json` states the minimum version of Claude Code, 2.1.110, and the site shows it on the page of the plugin.

## 1.0.0 (2026-12-22)

- Added the agents `spec-creator`, `implementation-planner`, `implementer` and `plan-verifier`.
- Added the skills `run-plan`, `workflow-retro` and `engineering-insights`.
- Added `COMPATIBILITY.md` with the minimum versions.
- Depends on `engineering-paved-path`, `research-tools` and `architecture-review`, each `^1.0.0`.

## 0.1.0 (2026-12-22)

- Empty plugin, without components.
