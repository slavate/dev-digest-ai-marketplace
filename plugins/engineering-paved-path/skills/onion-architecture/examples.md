# Examples

Each pair shows a common violation and the fix the rules point to. The domain is a small shop; the paths
follow the reference layout in `SKILL.md`.

## 1. SQL in a route → repository (CRUD lane)

`modules/projects/routes.ts`, before:

```ts
import { eq } from 'drizzle-orm';
import * as t from '../../db/schema.js';
…
app.get('/projects', async (req) => {
  const { tenantId } = await getContext(container, req);
  const rows = await container.db.select().from(t.projects).where(eq(t.projects.tenantId, tenantId));
  return { projects: rows.map((r) => ({ id: r.id, … })) };
});
```

After: the query moves into the repository, and the route keeps parsing, calling and returning. No service is
needed, because there is no rule here.

```ts
// modules/projects/repository.ts
export class ProjectsRepository {
  constructor(private db: Db) {}
  list(tenantId: string): Promise<ProjectRow[]> {
    return this.db.select().from(t.projects).where(eq(t.projects.tenantId, tenantId));
  }
}

// modules/projects/routes.ts
const repo = new ProjectsRepository(container.db);
app.get('/projects', async (req) => {
  const { tenantId } = await getContext(container, req);
  return { projects: (await repo.list(tenantId)).map(toProjectDto) };
});
```

A route that already has rules in it (a sync, a cost sum, "latest per user") belongs in the logic lane instead:
route → service → repository, with the calculation as a pure domain function.

## 2. Schema type in a helper → row type from `db/rows.ts`

`modules/projects/helpers.ts`, before:

```ts
import * as t from '../../db/schema.js';
export function toProjectDto(row: typeof t.projects.$inferSelect): Project { … }
```

After:

```ts
// db/rows.ts
export type ProjectRow = typeof t.projects.$inferSelect;

// modules/projects/helpers.ts
import type { ProjectRow } from '../../db/rows.js';
export function toProjectDto(row: ProjectRow): Project { … }
```

## 3. Query inside application logic → repository method

`modules/settings/theme.ts` resolves a tenant's theme (a rule: a valid override, else the default), but runs
`container.db.select().from(t.settings)` itself. Split it:

```ts
// modules/settings/repository.ts: data only
async list(tenantId: string): Promise<{ key: string; value: unknown }[]> {
  return this.db.select({ key: t.settings.key, value: t.settings.value })
    .from(t.settings).where(eq(t.settings.tenantId, tenantId));
}

// modules/settings/theme.ts: the rule stays here, and the I/O goes through the repository
export async function getTheme(container: Container, tenantId: string) {
  const rows = await new SettingsRepository(container.db).list(tenantId);
  const parsed = Theme.safeParse(rows.find((r) => r.key === 'theme')?.value); // stored JSON is untrusted → parse here
  return parsed.success ? parsed.data : DEFAULT_THEME;
}
```

The settings route then reuses the same `SettingsRepository.list` instead of its own query.

## 4. Adapter depends on a module → move the constant inward

`adapters/search/index.ts` imports `modules/catalog/constants.ts`.
An adapter is a plug-in for a port, so it can't know about features. Move the constants it needs into the
adapter (or into the contracts if the module needs them too), and have the module import them from there.

## 5. Pure code in the adapters folder → move it into the core

`modules/imports/loader.ts` imports `adapters/files/csv-parser.ts`. Parsing a CSV string is pure
logic, not I/O. Move the parser inward (the core, or next to the type it returns) instead of inventing a port for it.

## 6. A new use case (logic lane), done right

"Accept all quotes below a price limit":

1. **Domain:** `selectAcceptable(quotes, limit)`, a pure function with a unit test.
2. **Repository:** `QuotesRepository.forOrder(orderId)` and `markAccepted(ids, tx?)`.
3. **Service:** `QuotesService.acceptBelow(tenantId, orderId, limit)` loads the quotes, calls the domain function,
   and persists the result. If several tables must change, it opens `container.db.transaction`.
4. **Route:** `POST /orders/:id/accept-below` with a Zod body `{ limit: z.number().positive() }`,
   which calls the service and returns the DTO.
5. **Check:** run the project's architecture check.
