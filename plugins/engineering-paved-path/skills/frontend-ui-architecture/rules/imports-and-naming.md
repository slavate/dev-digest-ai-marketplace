# Imports, barrels and naming

## Import direction

Imports flow one way, from specific code to shared code. Never the other way, and never sideways
between siblings:

```
app/<route>/**            may import →  src/components, src/lib, @acme/ui, @acme/contracts
src/components/**         may import →  src/lib, @acme/ui, @acme/contracts
src/lib/**                may import →  @acme/contracts (and its own files)
@acme/ui                  may import →  nothing app-specific
@acme/contracts           may import →  zod only
```

- A route must not import from another route's `_components` or `_lib`. Bulletproof React and FSD
  both forbid cross-feature imports. If you need to, that's the signal to promote the code (see
  `placement.md`).
- `src/lib` and `src/components` never import from `src/app`.
- Wieruch's deletion test: if you deleted a route folder, nothing outside that route should break.
- Bulletproof React enforces these rules with `import/no-restricted-paths`. Other options are
  `eslint-plugin-boundaries`, dependency-cruiser and Steiger (for FSD). Without a linter these rules are
  enforced only in review.

## Barrels (`index.ts` that re-exports)

- **Don't create barrels in app code.** No `index.ts` in component folders, no `components/index.ts`,
  no `export * from`. Import the file that defines the thing. All the sources that measured barrels
  agree on this: TkDodo (11k → 3.5k modules per page), Atlassian (75% fewer build minutes),
  Marvin Hagemeister, Bulletproof React, and Vercel's agent skill, which rates it CRITICAL. Barrels
  also cause import cycles.
- The accepted exception is **a library entry point**. `@acme/ui` and `@acme/contracts` are
  libraries, so their `index.ts` stays. Import UI only from `@acme/ui`, never from a
  layer file inside it.
- If the project already has a legacy `export *` barrel, import from the domain file
  (`@/lib/hooks/orders`), not from the barrel. Don't add new re-exports to it.
- An `index.ts` enforces nothing by itself. Anyone can still import a deep path. If you need a real
  module boundary, use a lint rule.

## Paths

- Inside one module (a component folder or a route segment), use `./`: `./styles`,
  `./_components/Row/Row`.
- Across modules, use the `@/` alias: `@/lib/api`, `@/components/app-shell/AppShell`. Never use
  `../../../../../lib/hooks`. Five levels of `../` break on every move and hide where the code lives.
- Contracts and design system use their own aliases: `@acme/contracts`, `@acme/ui`.
- Path aliases often live in both `tsconfig.json` and the test runner's config. When you add one, change
  both.

## Exports

- **Use named exports everywhere.** The Google TS style guide, GitLab and Backstage ADR003 all do:
  a named export gives one canonical name, which IDE rename and grep both rely on.
- Use `export default` only where the framework requires it: `page.tsx`, `layout.tsx`,
  `loading.tsx`, `error.tsx`, `not-found.tsx`, `template.tsx`, `default.tsx`, and modules loaded with
  `React.lazy` or `next/dynamic`.
- Don't export both a named and a default from the same component (`export { X, X as default }`).

## Naming

The rules react.dev makes non-negotiable:

- Components are PascalCase.
- Hooks start with `use` plus a capital letter, and only functions that call hooks get the prefix.
- Event handlers are `handleX`. Props that receive handlers are `onX`. Prefer domain names
  (`onPlaceOrder`) over DOM names (`onClick`) at component boundaries.
- Hooks are named after their purpose (`useOrderEvents`), not a lifecycle phase (`useMount`).

File names are a team choice. The sources split between kebab-case (Bulletproof, Wieruch, Next's own
special files), PascalCase (Airbnb, Josh Comeau) and snake_case (Google). Follow the project's convention; if it
has none, use this one:

| File | Case | Example |
|---|---|---|
| Component and its folder | PascalCase | `OrderCard/OrderCard.tsx` |
| Component test | same as the file + `.test` | `OrderCard.test.tsx` |
| Everything else (hooks, utils, domain modules) | kebab-case | `use-order-events.ts`, `order-status.ts` |
| Next.js special files | as Next requires | `page.tsx`, `not-found.tsx` |
| i18n namespaces | camelCase JSON | `messages/en/orderDetail.json` |

The boolean prefix (`isOpen`, `hasItems`) is a common convention, not a sourced rule. Use it
because it reads well.

Tests are colocated next to the code they test (Kent C. Dodds "Colocation"). E2E flows live in
their own folder.
