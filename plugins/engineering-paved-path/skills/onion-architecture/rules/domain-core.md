# Domain core: pure logic and contracts

The centre of the onion is the part worth protecting: the rules of the product and the contracts it
speaks. It must compile and run with no server, no DB and no network (tenet 4).

## Data in, data out

Follow Seemann's "functional core, imperative shell": the application ring does the I/O, then hands
**values** to pure domain functions and persists what they return.

```ts
// ✗ domain function reaches out
async function orderTotal(orderId: string, repo: OrdersRepository) { const lines = await repo.lines(orderId); … }

// ✓ the service fetches, the domain decides
const lines = await this.repo.lines(orderId);
const total = orderTotal(lines, discounts);      // pure, trivially unit-testable
```

- No `process.env`, no `fetch`, no `fs`, no SDK imports, no `container`.
- No hidden clock or randomness. Pass `now` or `rng` in when the result depends on them, and don't give them
  a constant default: a cache with `now = () => 0` never expires anything, and nobody notices.
- Return results; throw only for programmer errors or `AppError` subclasses the caller is expected to map.

## The core package or folder

- Allowed imports: its own files, the contracts, and `zod`. Enforced by `core-is-pure`.
- Taking a port (for example an `LLMProvider`) as an argument is fine, because the interface is ring 1.
  Importing the SDK that implements it is not: that code goes in `adapters/`.

## Contracts

- They are the innermost ring: Zod schemas, inferred types, port interfaces. They import only `zod` and themselves
  (enforced: `contracts-are-pure`).
- If the project vendors a copy of the contracts into several packages, a change goes into every copy.
