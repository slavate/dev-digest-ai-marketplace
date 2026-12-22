# Plugin guidelines

## Scope

- One plugin has one purpose. Its README says when to install it, in one sentence.
- If two plugins need the same sentence, merge them.

## Names

- Use kebab-case. The name is the prefix of every skill: `/<plugin>:<skill>`.
- A published name is permanent, because a rename breaks existing installs. To change the label, set `displayName`. If you must rename or remove a plugin, add it to `renames` in `marketplace.json`.
- `name` must be the same in `marketplace.json`, `plugin.json` and the folder.

## Layout

```
plugins/<name>/
├── .claude-plugin/plugin.json   # only the manifest goes here
├── skills/<skill>/SKILL.md
├── agents/
├── hooks/hooks.json
├── .mcp.json
├── CHANGELOG.md
└── README.md
```

The [site](SITE-SPEC.md) shows skills, agents, commands, hooks and MCP servers from these folders. It cannot show other components, or components declared in `plugin.json`, so CI fails on them. To use one, add it to `scripts/build-index.mjs` in the same pull request. CI also fails if a skill, agent or command has no `description`.

Users find components by the words in their names and descriptions, so use the words they would type. Add `keywords` to `plugin.json` for the topic filter.

Add only the folders you need. Keep `description` and `version` in `plugin.json`, not in `marketplace.json`.

## Paths

- Claude Code copies the plugin folder to a cache, so a path such as `../shared` does not work after install. To share a file between plugins, use a symlink to a target inside this repository.
- In hooks and MCP configuration, start paths with `${CLAUDE_PLUGIN_ROOT}`. Write data that must survive an update to `${CLAUDE_PLUGIN_DATA}`.
- Do not use Git LFS. Users would get pointer files.

## Reuse

- A skill that two plugins need lives in `engineering-paved-path`. The other plugins declare it in `dependencies` with a version range.
- Refer to a skill or agent of another plugin by its full name: `engineering-paved-path:security`.
- Plugins are public and work in any project. Do not name a project, its folders or its scripts. An agent gets them from its prompt or from the `## Project profile` section of the user's `AGENTS.md` or `CLAUDE.md`.
- In a skill, start the path of a script with `${CLAUDE_SKILL_DIR}`.
- Claude Code ignores `permissionMode`, `hooks` and `mcpServers` in the agents of a plugin.

## Skills

- `description` says what the skill does and when to use it. Claude uses it to choose the skill.
- Keep `SKILL.md` under 500 lines. Move details to `references/`.
- Write what Claude does not already know: your decisions, limits and reasons.
