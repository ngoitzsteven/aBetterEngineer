# Front-end testing

## What it is
An automated test is code that runs your code and checks the result. A **test runner** (here, Vitest) finds files named `*.test.ts`, runs every test in them, and reports which passed and which failed.

```ts
import { expect, it } from 'vitest';
it('adds VAT', () => {
  expect(withVat(100)).toBe(120);
});
```

Tests come in layers, often drawn as a **pyramid**:
- **Unit tests** (many): one function or module, no browser, milliseconds each.
- **Component tests** (some): one component rendered, events fired, output checked.
- **End-to-end tests** (few): the whole app in a real browser, clicking like a user.

## Why it matters
Without tests, every change risks breaking something you did not look at, and you only find out from users. With good tests you refactor, upgrade and add features with confidence, and the tests document how the code is meant to behave. Teams usually require tests in every pull request.

A test is only useful if it **fails when the code is wrong**. Tests that assert almost nothing, record snapshots of wrong output, or depend on today's date give false confidence. This lesson grades your tests by planting bugs in the code and checking that your tests catch them (this is called **mutation testing**).

## A small example
```ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { greeting, loadUser } from './user';

describe('greeting', () => {
  afterEach(() => vi.useRealTimers());

  it('says good morning before noon', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 5, 9, 0));   // control the clock
    expect(greeting('Ana')).toBe('Good morning, Ana');
  });
});

it('throws when the user is not found', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })));  // control the network
  await expect(loadUser(7)).rejects.toThrow('404');
  vi.unstubAllGlobals();
});
```
The full worked example is in `src/examples/23-testing/cart.test.ts`. Run `npm install`, then `npm test`, or `npx vitest` to re-run on every save.

## Key terms
- **Arrange / act / assert**: set up input, call the code, check the result.
- **Matcher**: `toBe` (same value or object), `toEqual` (same contents), `toThrow`, `toHaveBeenCalledWith`, `resolves` / `rejects`.
- **Edge case**: the inputs where bugs hide: empty, one item, ties, boundaries, very large values.
- **Behaviour vs implementation**: assert on outputs and effects, not on internal details, so refactors do not break tests.
- **Snapshot test**: compares output to a stored copy. Detects change, not correctness.
- **Test double (mock, stub, fake)**: a stand-in for something you do not control, like `fetch` or the clock.
- **Flaky test**: passes or fails depending on time, order, network or machine.
- **Mutation testing**: planting small bugs to see whether the tests catch them.

## Check your understanding
1. A test calls `sortTasks(list)` and checks only that the result has the same length. Which bugs can it not catch?
2. Why does a snapshot of `summarize(tasks)` pass even if the percentage was wrong when it was recorded?
3. A test of "due today" passes in London and fails in Los Angeles at 5 PM. What is it probably doing?
4. Why is it better to fake `fetch` than to call a real test server in a unit test?

## Further reading
- Vitest: Getting started https://vitest.dev/guide/
- Vitest: Mocking (timers, globals, functions) https://vitest.dev/guide/mocking
- Kent C. Dodds: Write tests. Not too many. Mostly integration. https://kentcdodds.com/blog/write-tests
- Martin Fowler: The practical test pyramid https://martinfowler.com/articles/practical-test-pyramid.html
