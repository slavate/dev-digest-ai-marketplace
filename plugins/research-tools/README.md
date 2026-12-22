# research-tools

An agent that answers one concrete question, with evidence, and changes nothing.

**Install this if** you need facts about a codebase, a library or an API before you decide or write code.

[sdd-engineering](../sdd-engineering/) uses this agent and installs the plugin for you.

## Install

```shell
claude plugin marketplace add slavate/dev-digest-ai-marketplace
claude plugin install research-tools@dev-digest
```

## Agent: `researcher`

| Mode | Answers | Evidence |
| --- | --- | --- |
| Repository | Where and how something works in your code | `path:line` that it has read |
| External | What the official documentation, a specification or release notes say | Links to pages it has read, primary sources first |
| Both | Questions such as "does our version of the library support this?" | Both kinds |

It picks the mode from your question.

## How to use

Ask Claude in your own words, or name the agent:

```
@agent-research-tools:researcher Where does the server verify the webhook signature?
@agent-research-tools:researcher Does Fastify 5 still support callback-style plugins? Scope: official docs.
```

For several questions, ask for one agent per question. They can run at the same time.

**A good question** has a subject and a scope: a part of the repository, or a library and its version. For "look into caching", the agent does not start. It returns up to three questions instead.

## What you get

A short report with the answer, a confidence level, the findings with their evidence, what it did not find, and where it looked. Facts and inferences are marked separately.

## Good to know

- The agent has no tools for editing files. It can run shell commands, and only its instructions limit them to read-only ones.
- External research sends search queries to the web. The agent is told to keep names, secrets and internal URLs out of them.
- The plugin has no hooks or MCP servers.

Changes are in the [changelog](CHANGELOG.md).
