/**
 * Onion Architecture rules for a TypeScript backend. How to use them: rules/enforcement.md in this skill.
 *
 * Copy to .dependency-cruiser.cjs in the backend package, edit the constants below, then run:
 *   npx depcruise src --ignore-known --output-type err-long
 *
 * Paths are regexes relative to the working directory, not globs. `node_modules/<pkg>/` matches both pnpm
 * (node_modules/.pnpm/<pkg>@x/node_modules/<pkg>/) and npm layouts.
 */

// ---- Edit these to match the project. A core or contracts package next to the backend: '^[.][.]/core/src/'.
const MODULES = '^src/modules/';
const DB = '^src/db/';
const ADAPTERS = '^src/adapters/';
const CONTRACTS = '^src/contracts/';
const CORE = '^src/core/';
const IO_LIBS = 'node_modules/(drizzle-orm|postgres|pg|ioredis|axios|openai|@anthropic-ai/[^/]+|@aws-sdk/[^/]+|stripe|nodemailer)/';
// ----

const ROUTES = `${MODULES}[^/]+/routes[.]ts$`;
const REPOSITORY = '/repository([.]ts$|/)';
const DELIVERY_GLUE = `${MODULES}(index[.]ts$|_shared/)`; // plugin registry + request context: Fastify-side
const DRIZZLE = 'node_modules/drizzle-orm/';
const FASTIFY = 'node_modules/(fastify|@fastify/[^/]+|fastify-[^/]+)/';

module.exports = {
  forbidden: [
    {
      name: 'routes-no-drizzle',
      comment:
        'Delivery ring: routes.ts parses input (zod) and calls a service or the module repository. ' +
        'Move this query into modules/<name>/repository.ts and return a DTO. See rules/fastify-routes.md.',
      severity: 'error',
      from: { path: ROUTES },
      to: { path: `${DRIZZLE}|${DB}(?!rows[.]ts$)` },
    },
    {
      name: 'application-no-infrastructure',
      comment:
        'Application/domain ring (service, helpers…) must not touch Drizzle, db/schema, Fastify or ' +
        'concrete adapters. Queries go to the repository; row shapes come from db/rows.ts; adapters come from ' +
        'the container as ports. See rules/layers.md.',
      severity: 'error',
      from: { path: MODULES, pathNot: `${ROUTES}|${REPOSITORY}|${DELIVERY_GLUE}` },
      to: { path: `${DRIZZLE}|${FASTIFY}|${DB}(?!rows[.]ts$)|${ADAPTERS}` },
    },
    {
      name: 'no-cross-module-repository',
      comment:
        "A module never imports another module's repository. Use container.<name>Repo (composition root). " +
        'See rules/layers.md.',
      severity: 'error',
      from: { path: `${MODULES}([^/]+)/` },
      to: { path: `${MODULES}[^/]+${REPOSITORY}`, pathNot: `${MODULES}$1/` },
    },
    {
      name: 'adapters-point-inward',
      comment:
        'Adapters implement ports from the contracts and must not depend on feature modules. ' +
        '(adapter → db/ is fine: both are infrastructure.) Move shared constants inward. See rules/ports-adapters.md.',
      severity: 'error',
      from: { path: ADAPTERS },
      to: { path: MODULES },
    },
    {
      name: 'contracts-are-pure',
      comment:
        'The contracts are the innermost ring: types, zod schemas, port interfaces. ' +
        'Only zod and themselves. See rules/domain-core.md.',
      severity: 'error',
      from: { path: CONTRACTS },
      to: { pathNot: `${CONTRACTS}|node_modules/zod/` },
    },
    {
      name: 'core-is-pure',
      comment:
        'The core is pure domain logic: data in, data out. No server code, no DB, no HTTP, no SDKs. ' +
        'Put I/O in adapters/ and pass data in. See rules/domain-core.md.',
      severity: 'error',
      from: { path: CORE },
      to: { path: `^src/|${IO_LIBS}|${FASTIFY}`, pathNot: `${CORE}|${CONTRACTS}` },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true, // type-only imports couple layers too (e.g. `import type { UserRow }`)
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'require', 'node', 'default'] },
  },
};
