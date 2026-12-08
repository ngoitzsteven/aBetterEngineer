# JavaScript core: values, scope, closures and this

## What it is
These are the rules of the language underneath every framework: how values are stored and compared, where a variable is visible, what a function remembers, and what `this` points to.

- **Values**: primitives (numbers, strings, booleans, `null`, `undefined`) are copied. Objects and arrays are passed by reference: two variables can point at the same object.
- **Scope**: `let` and `const` live inside the nearest `{ }` block. `var` lives in the whole function, and is hoisted (it exists, as `undefined`, before its line runs).
- **Closures**: a function keeps access to the variables around it after the outer code has finished.
- **this**: set by how a function is called, not where it is written. Arrow functions have no `this` of their own; they use the one around them.

## Why it matters
Stale values in event handlers, methods that crash when passed as callbacks, edits that leak into data they should not touch, and a `0` treated as "missing" are some of the most common bugs in real code. They all come from these rules, not from a library.

## A small example
```js
// Closures capture the variable, not its current value.
const fns = [];
for (var i = 0; i < 3; i++) fns.push(() => i);
fns.map(f => f()); // [3, 3, 3]  one shared i
// with let:         [0, 1, 2]  a new i per iteration

// this depends on the call.
const timer = { ticks: 0, tick() { this.ticks++; } };
timer.tick();             // fine: this === timer
const t = timer.tick;
t();                      // TypeError in strict code: this is undefined
setTimeout(() => timer.tick(), 0); // fine

// Spread is shallow.
const a = { name: 'Ann', tags: ['x'] };
const b = { ...a };
b.tags.push('y');         // a.tags is now ['x', 'y'] too
const c = structuredClone(a); // deep copy, nothing shared

// Falsy values: 0, '', NaN, null, undefined, false
const qty = 0;
qty ? 'some' : 'none';    // 'none', probably not what you meant
qty ?? 'none';            // 0: ?? only replaces null and undefined
```
The full worked example is in `src/examples/11-js-core/playlist.ts`.

## Key terms
- **Reference**: a pointer to an object. Copying the variable copies the pointer, not the object.
- **Block scope / function scope**: where `let`/`const` and `var` are visible.
- **Hoisting and the temporal dead zone**: declarations are processed before code runs. `var` reads as `undefined` early; `let`/`const` throw until their line.
- **Closure**: a function together with the variables it captured.
- **Shallow vs deep copy**: one level copied vs everything copied.
- **Strict equality (`===`)**: compares without type conversion. `==` converts first (`0 == ''` is true).
- **Nullish coalescing (`??`)**: a default that only applies to `null` and `undefined`, unlike `||`.

## Check your understanding
1. Why does a closure built inside a `for (var ...)` loop see the last value?
2. What is `this` inside a regular method that was passed to `forEach` on its own? How do you fix it?
3. After `const b = { ...a }`, which changes to `b` also show up in `a`?
4. What is the difference between `count || 10` and `count ?? 10` when `count` is `0`?

## Further reading
- MDN: Closures https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures
- MDN: this https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this
- MDN: structuredClone() https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone
- MDN: Equality comparisons and sameness https://developer.mozilla.org/en-US/docs/Web/JavaScript/Equality_comparisons_and_sameness
