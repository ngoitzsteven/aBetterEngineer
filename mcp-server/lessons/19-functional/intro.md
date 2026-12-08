# Functional programming techniques

## What it is
Functional programming (FP) is a style where programs are built from **pure functions** (same input, same output, no side effects) that are combined into bigger ones. Data is treated as **immutable**: instead of changing a value, you create a new one.

JavaScript is not a purely functional language, but it has everything you need: functions are values you can pass around and return, and arrays come with `map`, `filter` and `reduce`. Lessons 6 and 7 introduced pure functions and data manipulation; this lesson goes further.

## Why it matters
Pure, immutable code is easy to test (give it values, check what comes back), easy to reason about (nothing changes behind your back), and safe to reuse. Frameworks rely on it: Stencil, React and Redux detect changes by comparing references, so mutating nested data causes "the screen did not update" bugs. Keeping time, randomness, network and storage at the edges is what makes any code base testable.

## A small example
```ts
// Higher-order function: returns a function.
const hasTag = (tag: string) => (post: Post) => post.tags.includes(tag);
posts.filter(hasTag('news'));

// Immutable nested update: copy each level on the path.
const withTag = posts.map(p => p.id === 3 ? { ...p, tags: [...p.tags, 'featured'] } : p);

// Composition.
const pipe = (...fns) => x => fns.reduce((acc, fn) => fn(acc), x);
const frontPage = pipe(onlyPublished, newestFirst, take(5));
frontPage(posts);

// Side effects at the edge: inject the clock.
const isExpired = (post: Post, now: number) => post.expiresAt < now;  // pure, testable
isExpired(post, Date.now());                                          // the impure call lives outside
```
The full worked example is in `src/examples/19-functional/playlist-pipeline.ts`.

## Key terms
- **Pure function**: depends only on its arguments and changes nothing outside itself.
- **Side effect**: anything else: changing inputs or globals, reading the clock, random numbers, network, storage, logging.
- **Higher-order function**: a function that takes or returns a function.
- **Immutability**: never changing data in place. `readonly` (compile time) and `Object.freeze` (run time, shallow) help enforce it.
- **Composition / pipeline**: connecting functions so the output of one is the input of the next.
- **Currying / partial application**: turning `f(a, b)` into `f(a)(b)`, or fixing some arguments now and the rest later.
- **Dependency injection**: passing impure things (clock, random, fetch) in as parameters.

## Check your understanding
1. Why is `[...tasks]` not enough to update `tasks[0].tags` immutably?
2. Why does putting the data argument last (`paginate(page, size)(tasks)`) make functions easier to compose?
3. How would you test a function that calls `Date.now()` inside? How does passing `now` in change that?
4. When is a plain `for` loop still the clearer choice?

## Further reading
- MDN: Functions (first-class functions and closures) https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions
- MDN: Object.freeze() https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/freeze
- Professor Frisby's Mostly Adequate Guide to Functional Programming (free book) https://mostly-adequate.gitbook.io/mostly-adequate-guide/
- TypeScript Handbook: readonly arrays https://www.typescriptlang.org/docs/handbook/2/objects.html#the-readonlyarray-type
