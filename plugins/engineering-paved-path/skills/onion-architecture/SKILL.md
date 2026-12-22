---
name: onion-architecture
description: "Onion Architecture rules for a TypeScript backend (Fastify, Drizzle, Zod): which ring a file belongs to, what it may import, where routes, services, repositories, adapters, ports and the DI container fit, and a dependency-cruiser config that enforces it. Use this skill whenever you add or change backend code: a new module, route, service, repository, adapter or port; moving a query; deciding 'where does this code go'; reviewing a backend diff for layering; or fixing a dependency-cruiser violation. Use it even when the user does not say 'architecture'."
metadata:
  tags: architecture, onion, clean-architecture, ports-and-adapters, fastify, drizzle, zod, dependency-cruiser, backend
---

# Onion Architecture for a TypeScript backend

The point is one rule: **source code dependencies point inward only**. The domain logic and the
contracts at the centre must keep working when Fastify, Drizzle, Postgres or an external SDK change.
Infrastructure is replaceable; the domain is not. Palermo's four tenets, which everything below applies:

1. The application is built around an independent object model.
2. Inner layers define interfaces. Outer layers implement interfaces.
3. Direction of coupling is toward the center.
4. All application core code can be compiled and run separate from infrastructure.

An outer ring may call **any** inner ring directly (not only the next one), so a route may call a
pure helper without a pass-through service.

## Map the rings onto the project first

The paths in this skill are a **reference layout**, not a requirement. Before you apply a rule, find the
project's own folder for each ring, from its `AGENTS.md`, `CLAUDE.md` or the code. The project's names and
documented exceptions win. Do not rename or restructure folders to match this table.

| Ring (inner → outer) | What lives there | Reference layout |
|---|---|---|
| **1 · Domain core** | Contracts (Zod schemas, DTO types, **port interfaces**); pure domain logic | `src/contracts/**` and `src/core/**` (either can be its own package), pure files such as `modules/<name>/pricing.ts`, `modules/*/constants.ts` |
| **2 · Application** | Use cases: orchestrate domain + ports, own transactions | `modules/<name>/service.ts` and files extracted from it, `helpers.ts` (DTO mappers) |
| **3 · Infrastructure** | Drizzle and Postgres, SDK clients, filesystem | `modules/<name>/repository.ts` or `modules/<name>/repository/`, `src/db/**`, `src/adapters/**` |
| **4 · Delivery and composition** | HTTP (Fastify), the plugin registry, request context, the DI container, boot | `modules/<name>/routes.ts`, `modules/index.ts`, `modules/_shared/`, `app.ts`, `server.ts`, `platform/container.ts` |

A folder such as `platform/` is usually mixed: `container.ts` is the composition root (it may import
everything); `errors.ts` and `config.ts` are inner-ring utilities anyone may import; job queues, SSE and
loggers are infrastructure.

## Who may import what

| From ↓ / may import → | drizzle-orm, `db/schema` | `db/rows.ts` (row types) | fastify | `adapters/*` (concrete) | own `repository` | other module's `repository` | contracts |
|---|---|---|---|---|---|---|---|
| `routes.ts` | ✗ | ✓ | ✓ | ✗ | ✓ (CRUD lane) | ✗ | ✓ |
| service and other application files | ✗ | ✓ | ✗ | ✗ | ✓ | ✗ (use `container.xRepo`) | ✓ |
| `repository.ts` | ✓ | ✓ | ✗ | ✗ | — | ✗ | ✓ |
| `adapters/*` | ✓ (infra to infra) | ✓ | ✗ | ✓ | ✗ | ✗ | ✓ |
| contracts, core | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ (and only `zod`) |

Details and the reasons behind each cell are in `rules/layers.md`.

## Two lanes: choose per endpoint

Onion is not free. Every source warns against wrapping CRUD in ceremony ("If your domain layer would
be empty, you don't have a domain to protect"). So:

- **CRUD lane:** read or write rows and return DTOs, with no rules. Use `routes.ts → repository → helpers mapper`. No service.
- **Logic lane:** anything with rules, orchestration, several repositories or ports, external calls or
  transactions. Use `routes.ts → service.ts → repository / ports / domain functions`.

Move an endpoint from the CRUD lane to the logic lane once it gains its first rule. Drizzle stays out of `routes.ts` in **both** lanes.

## Where does this code go?

Answer these questions in order and stop at the first "yes":

1. Is it a type, a Zod schema or an interface another package must share? It goes in the contracts. If the project
   keeps several copies of its contracts, change all of them.
2. Is it a pure function of its inputs (no I/O, no clock, no env)? It goes in the domain ring: the core package, or a
   pure file in the module.
3. Does it talk to Postgres? It goes in `modules/<name>/repository.ts`.
4. Does it talk to another external system (an HTTP API, an LLM, the filesystem, a CLI)? Make it an adapter behind a port: see `rules/ports-adapters.md`.
5. Does it parse HTTP input, choose a status code or know about `req` and `reply`? It goes in `routes.ts`.
6. Does it coordinate the above for one use case? It goes in `service.ts`.

## Workflow

1. **Before writing:** place every new file and function with the questions above. If something does not fit
   cleanly, that is a design signal, so do not paper over it with an import.
2. **While writing:** follow the rule file for the ring you are in:
   - `rules/fastify-routes.md`: thin routes, Zod at the edge, the error mapping.
   - `rules/drizzle-repositories.md`: queries, row types, the pg-error translation, transactions.
   - `rules/ports-adapters.md`: adding or changing an external integration.
   - `rules/domain-core.md`: pure logic, with data in and data out.
   - `rules/zod-boundaries.md`: parse, don't validate.
3. **After writing:** run the project's architecture check, if it has one. `rules/enforcement.md` shows how to
   add it with dependency-cruiser. Propose that; don't install it in an unrelated change.
   A violation's `comment` tells you the fix. Fix the code. **Never** regenerate the baseline to make a new
   violation go away; the baseline only shrinks.
4. Before and after examples are in `examples.md`.

## Tests follow the rings

| Ring | Test style |
|---|---|
| Domain (core, pure helpers) | Plain unit tests with no mocks and no Docker. If you need a mock here, I/O has leaked inward. |
| Application (service) | Unit tests with fake ports injected through the container. |
| Infrastructure (repository) | Integration tests against a real Postgres, for example with testcontainers. |
| Delivery (routes) | `app.inject()` tests through the app factory. |

## Red flags (stop and re-place the code)

- `import … from 'drizzle-orm'` or `db/schema` in a `routes.ts`, `service.ts` or `helpers.ts`.
- `typeof schema.x.$inferSelect` outside a repository. Add the row type to `db/rows.ts` instead.
- `container.db.select/insert/update…` anywhere except a repository. A service may only *pass*
  `container.db` to its own repository's constructor.
- `FastifyRequest`, `FastifyReply` or `app` passed into a service or domain function.
- An adapter importing from `modules/`, or the core importing a server path or an SDK.
- `process.env` in a module or in the core. Env is read by `platform/config.ts` and the infrastructure
  (`adapters/`, `db/` scripts) and nothing else.
- `reply.code(404)` decided in a service. Throw `NotFoundError` and let the global handler map it.
- A Zod `.parse()` deep inside a service on data that a route or adapter already parsed.

## What we deliberately do not do

For a small or medium app these are YAGNI, and several sources call them overkill: CQRS or command buses, domain-event buses
or outbox, Result/Either libraries, a value object per primitive, separate persistence models with mappers
for every table, a DI framework (Inversify, Awilix), or an interface per repository. Add one only when a
concrete need appears: a second implementation, a unit test that needs a fake, or a multi-aggregate transaction.

## References

The articles behind each rule, with the takeaway used from each, are in `references.md`.
