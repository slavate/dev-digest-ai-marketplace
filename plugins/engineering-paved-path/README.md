# engineering-paved-path

Reusable engineering skills for TypeScript projects: where code goes, how to write it and how to test it.

**Install this if** you want Claude to follow proven practices for React, Next.js, Fastify, architecture, testing and security.

This is also the base of two other plugins: [architecture-review](../architecture-review/) and [sdd-engineering](../sdd-engineering/) use its skills and install it for you.

## Install

```shell
claude plugin marketplace add slavate/dev-digest-ai-marketplace
claude plugin install engineering-paved-path@dev-digest
```

## Skills

| Skill | Use it for |
| --- | --- |
| `onion-architecture` | Where backend code goes and what it may import: routes, services, repositories, adapters. Includes a dependency-cruiser config that checks the rules |
| `frontend-ui-architecture` | Where a component, hook, query or constant goes, and when to split a component. Covers the Next.js App Router |
| `fastify-best-practices` | Routes, plugins, schemas, hooks, errors, authentication, logging and deployment in Fastify |
| `react-best-practices` | Component design, state, hooks and common React mistakes |
| `react-testing-library` | Component and hook tests that follow what a user does |
| `unit-testing` | Unit tests that do not depend on the clock, the network or a real model |
| `security` | Checking code against the OWASP Top 10, with safe and unsafe examples |
| `engineering-insights` | Reading and updating `INSIGHTS.md`: the lessons a project's code does not show |

## How to use

You do not have to call anything. Claude picks a skill by its description when the task matches:

> Add an endpoint that returns the orders of a customer.

To call a skill yourself, use its full name:

```
/engineering-paved-path:onion-architecture where should the CSV export live?
/engineering-paved-path:security review the login route
/engineering-paved-path:engineering-insights wrap up
```

In an agent of your own, preload a skill with its full name:

```yaml
skills:
  - engineering-paved-path:react-best-practices
```

## Make it fit your project

The architecture skills describe a **reference layout**, such as `src/modules/<name>/routes.ts`. Your folders may have other names. Claude maps the layout to your project, and a rule in your `AGENTS.md` or `CLAUDE.md` always wins. It helps to write down there:

- which folder holds which layer;
- the exceptions you agreed on;
- the command that checks the architecture, if you have one.

## Good to know

- The skills assume TypeScript. The architecture skills use Fastify, Drizzle, Zod, Next.js and TanStack Query in their examples. The `security` examples use Express and MongoDB.
- `engineering-insights` writes to `INSIGHTS.md` files in your project. It only adds lines, and it asks before it creates a file.
- The plugin has no hooks or MCP servers and sends no data to external services.
- Some skills are the work of other authors. See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

Changes are in the [changelog](CHANGELOG.md).
