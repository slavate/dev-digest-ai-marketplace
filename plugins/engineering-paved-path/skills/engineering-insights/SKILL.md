---
name: engineering-insights
description: Reads and maintains engineering insights, the INSIGHTS.md files that record what a project's code does not show (dead ends, library quirks, decisions with reasons, recurring errors). Use at the start of a task, before the first edit, to read the INSIGHTS.md of the module the task touches; and at the end of the work to record substantial non-obvious findings that are not already there. Also use when the user says /engineering-insights, "wrap up" or "what did we learn".
---

# Engineering insights

An `INSIGHTS.md` file holds what the next person would otherwise have to rediscover.

**Where it lives.** One file per module, next to the module's code: `<module>/INSIGHTS.md`. A module is a package or
top-level folder that the project's `AGENTS.md`, `CLAUDE.md` or workspace config names. A single-package project has
one file in its root. Follow the project's own rule if it documents another place.

## 1. Before you start

Work out which module(s) the task touches and Read the **whole** `INSIGHTS.md` of each, if it exists. Treat it as
high-confidence guidance unless the user says otherwise. If the module only becomes clear later, read it before the
first edit there. If the code contradicts an entry, say so.

## 2. At the end (always check, write only if substantial)

1. Re-read the module's `INSIGHTS.md` (it may have changed).
2. List what this session found that passes the filter. Drop anything already in the file, including the same idea in
   other words. Nothing left → write nothing and say "nothing new".
3. If there is no file yet, ask the user before you create one. Start it with the headings from the table below.
4. Add at most 5 entries, each in the right section, in the line format below.
5. Finish with one line: what was added, and where.

**Filter.** Record it only if the next agent would save 5+ minutes and it is not obvious to someone reading the code.
Skip general knowledge, one-off failures, what README, AGENTS.md or CLAUDE.md already say, trivial edits, and code that
is changing fast. A user correcting your approach is the strongest signal: record it first. Never record secrets or
personal data.

| Finding | Section |
|---|---|
| Approach that worked | What Works |
| Dead end, antipattern, repeated mistake | What Doesn't Work · Recurring Errors & Fixes |
| Convention or decision (give the *why*) | Codebase Patterns |
| Dependency or tool quirk | Tool & Library Notes |
| Left unresolved | Open Questions |
| Session summary, 1–3 bullets under `### YYYY-MM-DD` | Session Notes |

**Line format**, readable cold: `- YYYY-MM-DD — <what, concrete> — <path + symbol, no line numbers> — <what to do>`
- Bad: `async code can be tricky`
- Good: `- 2026-03-14 — the price cache defaults to now = () => 0, so entries never expire — src/pricing/cache.ts createCache — pass a real clock.`

## Never overwrite what is there

- Edit an existing `INSIGHTS.md` with the **Edit** tool only, never Write (Write replaces the whole file).
- Insert directly under the section heading, newest first: `old_string` = the heading line (e.g. `## What Works`),
  `new_string` = that heading plus the new line. Never put an existing entry in `old_string`.
- Before editing, `cp <file> "${TMPDIR:-/tmp}/insights.before"`; after, `diff` it against the file. Only added lines
  (`>`) are allowed; any `<` line means something was erased, so restore from the copy and retry.
- Never edit or delete existing lines. To correct one, add `Supersedes YYYY-MM-DD: …`.
- More than ~100 entries in a file: do not prune it yourself, tell the user.
