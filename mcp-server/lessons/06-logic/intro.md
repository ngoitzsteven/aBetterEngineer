# Pure functions and business logic

## What it is
**Business logic** is the rules of your app: what counts as overdue, what is visible under a filter, how a total is calculated. It is separate from **presentation**, which is how things look.

A **pure function**:
- always returns the same output for the same input,
- does not change its inputs,
- has no side effects (no DOM, network, timers, random numbers or global variables).

## Why it matters
Pure functions are the easiest code to understand, test and reuse. You can test them with one line of input and no browser. You can move them to a back end unchanged. When logic is buried inside `render()`, every bug needs the whole app running to reproduce.

## A small example
```ts
export interface Order {
  id: number;
  total: number;
  paid: boolean;
}

// Pure: same input, same output, input untouched.
export function unpaidTotal(orders: Order[]): number {
  return orders.filter(o => !o.paid).reduce((sum, o) => sum + o.total, 0);
}

// Impure: depends on and changes the outside world.
let count = 0;
export function countAndLog(orders: Order[]) {
  count += orders.length;   // changes a global
  console.log(count);       // side effect
}
```
Testing a pure function is trivial:
```ts
unpaidTotal([{ id: 1, total: 10, paid: false }, { id: 2, total: 5, paid: true }]); // 10
```

The full, commented worked example is in your project at `src/examples/06-logic/orders.ts`. Run `npm start` and open http://localhost:3333/examples.html to see it running.

## Key terms
- **Side effect**: anything a function does besides returning a value.
- **filter**: returns a new array with the items that pass a test.
- **map**: returns a new array with every item transformed.
- **reduce**: combines all items into one value (a sum, a count, an object).
- **Unit test**: a small automated test of one function.

## Check your understanding
1. Is a function that calls `Date.now()` pure? Why or why not?
2. Why is it useful that `filter` returns a new array?
3. Name one piece of logic in the task board that would be painful to test inside `render()`.

## Further reading
- MDN: Array.prototype.filter() https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter
- MDN: Array.prototype.reduce() https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce
