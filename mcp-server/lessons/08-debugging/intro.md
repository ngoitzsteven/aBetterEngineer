# Debugging from a bug report

## What it is
Debugging is finding why the software does something different from what you expected, then fixing the cause. Most engineering time is spent reading and debugging existing code, so a repeatable method matters more than clever guesses.

## The method
1. **Reproduce.** Follow the report until you see the bug yourself. Write down exact steps. If you cannot reproduce it, you cannot know you fixed it.
2. **Narrow down.** Split the system in half: is the data wrong, or the display? Check inputs and outputs of each step until you find the first place a value is wrong.
3. **Find the root cause.** Keep asking "why?" The line where a symptom appears is often not the line that is wrong.
4. **Fix and verify.** Fix the cause, repeat the reproduction steps, and check nothing nearby broke. Ideally add a test so it cannot come back.

## Tools
- `console.log(value)` to print values. `console.table(array)` is great for lists.
- The `debugger;` statement pauses execution when devtools is open.
- Browser devtools: Elements (live DOM), Console (errors), Sources (breakpoints), Network (requests).
- The docs. Many bugs come from a wrong assumption about what an API does.

## A small example
```ts
const scores = [10, 9, 100];
const top = scores.sort();      // expected [9, 10, 100]
console.log(top);               // [10, 100, 9]  ??
console.log(scores);            // [10, 100, 9]  the original changed too!
```
Two surprises, one line. Reading the docs for `Array.prototype.sort` explains both: by default it compares values **as strings**, and it **sorts in place**. The fix:
```ts
const top = [...scores].sort((a, b) => a - b);
```
A comparator returns a negative number when `a` should come first, positive when `b` should, and 0 when equal.

The full, commented worked example is in your project at `src/examples/08-debugging/scores.ts`. Run `npm start` and open http://localhost:3333/examples.html to see it running.

## Key terms
- **Reproduction steps**: the exact actions that trigger the bug.
- **Symptom vs root cause**: what you see vs why it happens.
- **Regression**: a bug that comes back, or a fix that breaks something else.
- **Comparator**: the function you pass to `sort` to decide order.

## Check your understanding
1. Why reproduce a bug before changing any code?
2. A list looks wrong only after clicking a filter. Is the bug more likely in the display or in the data? How would you check?
3. What does a comparator returning `b.priority - a.priority` do?

## Further reading
- MDN: Array.prototype.sort() https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort
- Chrome DevTools: Debug JavaScript https://developer.chrome.com/docs/devtools/javascript
