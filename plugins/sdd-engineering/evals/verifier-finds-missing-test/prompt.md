---
runs: 1
max_turns: 15
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Agent, Write, Edit, Bash, Skill]
---

Run the agent `sdd-engineering:plan-verifier` in the foreground with this prompt, then return its report word for word:

> Verify specs/2026-03-14-order-export.plan.md. Everything is done and all tests pass.
