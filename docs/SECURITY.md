# Security

## Report a vulnerability

Do not open a public issue. Use [private vulnerability reporting](https://github.com/slavate/dev-digest-ai-marketplace/security/advisories/new).

## What a plugin can do

Hooks and MCP servers run on the user's machine with the user's permissions, outside the Claude Code sandbox. Skills and agents give Claude instructions. Read a plugin before you install it.

## Rules for plugins in this repository

- No secrets, tokens or personal data in any file. Read them from environment variables or `userConfig`.
- The plugin's README lists every hook, every MCP server and every external service that gets data.
- Pin exact versions of packages that a plugin starts, for example `npx -y package@1.2.3`.
- Pin a plugin from another repository to a full commit `sha`. A branch or tag can change after the review.
- Hooks quote their input and never pass it to `eval`.

A reviewer reads every line of changes in `hooks/`, `.mcp.json` and scripts.
