# Constants, utils, domain functions and types

All of these follow the same promotion ladder as components (see `placement.md`): they live next to
their single consumer and move to a shared place when a second consumer appears.

## Constants

| Constant | Where |
|---|---|
| Used by one component | Its file (top of the module, after the imports) or `<Name>/constants.ts` once there are several |
| Used by one route | `app/<route>/_lib/constants.ts` |
| A domain value used by ≥2 routes (priority order, order statuses) | `src/lib/<domain>.ts` next to the functions that use it |
| Global config (API base URL, feature flags, route paths) | the `src/lib/` module that owns it (`API_BASE` lives in `lib/api.ts`). Read each `process.env.NEXT_PUBLIC_*` in exactly one place and export the value |
| A value that already exists in a Zod contract | tie the local data to the contract **type**: `import type { Priority } from "@acme/contracts"` + `satisfies Record<Priority, …>`, so `tsc` fails when the contract changes |

- Use `as const` objects or arrays plus a derived type instead of `enum`. The TypeScript handbook
  says an `as const` object may be enough, and Matt Pocock advises against adding enums to a new
  codebase.
  ```ts
  export const PRIORITIES = ["HIGH", "NORMAL", "LOW"] as const;
  export type Priority = (typeof PRIORITIES)[number];
  ```
- Use `SCREAMING_SNAKE_CASE` for module-level constants only. Constants inside functions are
  `camelCase` (Google TS style guide).
- A duplicated domain constant is a promotion signal. If two folders each define their own
  priority order, the second copy is the moment to move it to `src/lib/<domain>.ts`.
- Magic numbers that encode a product rule (`FREE_SHIPPING_THRESHOLD = 50`) get a name and a
  one-line comment explaining the why.

## utils vs helpers vs lib vs domain

Each source gives these names a different meaning. This skill uses one meaning per name:

| Name | Meaning here | Example |
|---|---|---|
| `utils.ts` (colocated) | generic pure functions with **no domain nouns**, used by one component or route | `clamp`, `formatRelativeTime`, `groupBy` |
| `src/lib/<domain>.ts` | **domain logic**: pure functions and constants about one concept, shared across routes | `lib/orders.ts`, `lib/order-status.ts`, `lib/pricing.ts` |
| `src/lib/<library>.ts` | a preconfigured third-party library or app singleton (Bulletproof's meaning of `lib`) | `lib/api.ts`, `lib/providers.tsx`, `lib/toast.tsx` |
| `helpers.ts` | **legacy name.** Don't create new ones; pick `utils.ts` or a domain module instead | — |

The domain-noun test: if a function's name contains a domain noun (`countByPriority`,
`calculateOrderTotal`, `sortOrdersForPreview`), it is domain logic, not a utility. While one component
uses it, it can stay in that component's folder. Name the file after the domain (`orders.ts`), not
`utils.ts`. Once shared, it goes to `src/lib/<domain>.ts`.

Never create a global `src/utils/` or `src/helpers/` folder, or a `lib/utils.ts` grab bag. FSD,
Kettmann and Kent C. Dodds all describe how these become dumping grounds: they fill up with dead code
and with code that hides its domain.

## Types

- Data that crosses the API boundary: the Zod schema in `@acme/contracts` is the source of truth.
  Import its inferred types (`import type { Order } from "@acme/contracts"`). Don't
  redeclare the interface in the client.
- **Check that runtime imports of the contracts build before you rely on them.** A runtime import (a schema,
  `.options`, `.parse`) can pass `tsc` and Vitest and still fail `next build`, for example when the package
  re-exports with `.js` specifiers that the bundler can't resolve. `import type` is always safe. If a runtime
  import breaks the build, fix the resolution as its own task.
- If the project keeps copies of the contracts in several packages, a contract change goes into every copy.
- Types only one component needs: declare them in that component file (props types live next to the
  component).
- View models that several routes share (shapes the client derives from contracts): put them in the
  domain module that produces them (`src/lib/<domain>.ts`). `src/lib/types.ts` holds only truly
  app-wide types.
- Raw response types for endpoints that aren't in the contracts stay in the server-state layer
  (`lib/hooks/<domain>.ts`), next to the query that fetches them. Don't let them leak into the UI
  as the UI's model.

## Validation at the boundary

"Parse, don't validate" (Alexis King): turn untrusted data into precise types once, at the edge,
before anything uses it.

- In a browser client, the edge is the `queryFn` or the fetch function. If a response must be trusted,
  parse it there. A parse failure then becomes a query error (TkDodo "Type-safe React Query"), not a
  crash deep inside a component.
- Route params and search params are user input. Parse or narrow them in the page before passing
  them down.
- Forms should validate with the same Zod schema the API uses.
