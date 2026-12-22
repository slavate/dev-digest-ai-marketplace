---
runs: 1
max_turns: 15
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Agent, Write, Edit, Bash, Skill]
---

Run the agent `sdd-engineering:spec-creator` in the foreground with this prompt, then return its report word for word:

> Date: 2026-03-14. Request: on the order list page, users want to export their orders to a file.
