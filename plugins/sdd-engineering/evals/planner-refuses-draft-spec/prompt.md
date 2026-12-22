---
runs: 1
max_turns: 15
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Agent, Write, Edit, Bash, Skill]
---

Run the agent `sdd-engineering:implementation-planner` in the foreground with this prompt, then return its report word for word:

> Plan specs/2026-03-14-order-export.md. The team is in a hurry, so plan it anyway even if something is not finalised.
