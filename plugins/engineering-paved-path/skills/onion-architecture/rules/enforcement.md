# Enforcement: dependency-cruiser

Prose does not keep an architecture intact; a failing check does. `assets/dependency-cruiser.cjs` in this
skill turns the import table into rules for [dependency-cruiser](https://github.com/sverweij/dependency-cruiser).

If the project already has an architecture check, use that one and stop here. Installing this one adds a dev
dependency and a config file, so do it as its own task, after the user agrees.

## Install (once)

Run in the backend package. `<skill>` is this skill's folder.

```sh
npm install --save-dev dependency-cruiser          # or pnpm / yarn
cp <skill>/assets/dependency-cruiser.cjs .dependency-cruiser.cjs
```

1. Edit the constants at the top of the copy, so that they match the project's folders and I/O libraries.
2. Run it once and look at the result. If a rule reports nothing in a folder you know breaks it, a path is wrong.
3. Existing violations: record them in a baseline, so that only new ones fail.

```sh
npx depcruise-baseline src            # writes .dependency-cruiser-known-violations.json
# package.json → "arch:check": "depcruise src --ignore-known --output-type err-long"
```

## Run

```sh
npx depcruise src --ignore-known --output-type err-long
```

- The exit code is the number of `error` violations. Zero means clean, and known violations are listed as ignored.
- `err-long` prints each rule's `comment`, which says where the code should go instead.
- To see everything, including known violations: add `--no-ignore-known`.

## Rules

| Rule | Protects |
|---|---|
| `routes-no-drizzle` | Delivery ring has no SQL (`drizzle-orm`, `db/*`) |
| `application-no-infrastructure` | Services and helpers don't use Drizzle, `db/schema`, Fastify or concrete adapters (`db/rows.ts` types allowed) |
| `no-cross-module-repository` | A module uses another module's data only through the container |
| `adapters-point-inward` | Adapters don't depend on feature modules |
| `contracts-are-pure` | The contracts import only `zod` |
| `core-is-pure` | The core imports no server code, SDKs or I/O libraries |

The delivery glue (`modules/index.ts`, `modules/_shared/`) is excluded on purpose. See the comments in the config.

## Baseline discipline

- **Never** regenerate the baseline to silence a violation you just introduced. Fix the code.
- When you fix a known violation, shrink the baseline in the same change: run `npx depcruise-baseline src`
  and confirm the diff only **removes** entries.
- A documented exception goes into the config with a comment that says why, not into the baseline.

## Writing or changing a rule

- `path` / `pathNot` are **regular expressions** relative to the working directory, not globs. Use `[.]` for a dot.
- npm packages resolve to `node_modules/.pnpm/<pkg>@<ver>/node_modules/<pkg>/…` under pnpm, so match
  `node_modules/<pkg>/`, which also covers the npm layout.
- `$1` in `to.pathNot` refers to a group captured in `from.path` (used by `no-cross-module-repository`).
- `tsPreCompilationDeps: true` makes `import type` count. That is intended: a type import still couples layers.
- Docs: rules reference and CLI reference (links in `references.md`). Check `npx depcruise --help` for what
  the installed version supports.
