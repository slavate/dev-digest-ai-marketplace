---
name: unit-testing
description: >
  Rules for hermetic Vitest unit tests: fixed clock, cleanup after each test, mocking only I/O boundaries,
  a fake LLM provider, no snapshots of dynamic output, and a comment stating the expected behaviour before
  each assertion.
  TRIGGER when: writing, extending or reviewing a unit test file, "add unit tests", "cover this with
  tests", "flaky test", "what should I mock", vi.useFakeTimers, toMatchSnapshot, faking an LLM client.
  Does NOT cover integration tests that need a database, or browser e2e. For React components and hooks
  also use react-testing-library.
---

# Unit Testing

Rules for unit test files. These tests are hermetic: no Docker, no network, no real clock. The examples use
Vitest; in Jest, `vi` is `jest`. If the project documents its own test conventions, those win.

## 1. Fixed clock

Never call `Date.now()` or `new Date()` without arguments anywhere in a test file. For any time-dependent
code, freeze time with `vi.useFakeTimers()` and set a fixed date with `vi.setSystemTime()`:

```ts
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-15T12:00:00Z'));
});
```

## 2. Cleanup after the test

Everything a test opens or replaces (fake timers, mocks, spies, temp files, servers) has a matching
`afterEach` or `afterAll`. No state leaks between tests. Fake timers are always restored in `afterEach`;
`vi.stubGlobal()` needs `vi.unstubAllGlobals()`, because `vi.restoreAllMocks()` does not undo it.

```ts
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
```

## 3. Mock only I/O boundaries

Prefer real objects. Mock only DB connections, network calls, clocks, and adapters that are not
implemented yet. Never mock the unit under test itself.

## 4. LLM through a fake provider

Inject a fake at the interface the code uses to reach the model; never call a real one. Look for an
existing fake in the project before you write a new one.

```ts
const llm: LLMProvider = { complete: async () => fixture };
```

Assert on the parsed structure of the output (fields, types, counts), never on raw or exact
LLM-generated text.

## 5. No snapshots of dynamic output

Do not use `toMatchSnapshot()` or `toMatchInlineSnapshot()` on output that contains LLM text,
timestamps, or random ids. Match the shape instead:

```ts
// a saved order gets an id and keeps its status
expect(order).toMatchObject({ id: expect.any(String), status: 'paid' });
```

## 6. State the expected behaviour before each assertion

The line directly above every `expect` statement is a comment with the behavioural contract: what must
hold, not what the code currently does.

- **Setup, then comment, then `expect`.** Finish the setup first. Even one `const` between the comment and
  the `expect` breaks the rule: move the comment down.
- **One comment per `expect`.** Adjacent assertions need a comment each, also when they check the same value.

```ts
const email = 'ann@example.com';
await createUser({ email });
// creating two users with the same email must fail
await expect(createUser({ email })).rejects.toThrow();
// the first user is still there
expect(await countUsers({ email })).toBe(1);
```

```ts
// WRONG: the comment is above the setup, not above the assertion
// an expired token is rejected
const token = issueToken({ ttlSeconds: 0 });
expect(verifyToken(token)).toBe(false);
```

If the contract is unclear, do not assert current behaviour. Leave this with no `expect` under it:
`// TODO: contract unclear — skipping assertion`.

Before you finish, go through every `expect` in the file and check the line above it.
