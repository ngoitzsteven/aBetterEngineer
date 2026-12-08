# Using a debugger

## What it is
A debugger lets you pause a running program at a chosen line and look inside it: the value of every variable, which functions called which, and what happens one step at a time. Every browser has one (DevTools, Sources panel), Node has one built in (`node --inspect`), and editors like VS Code connect to both.

Lesson 8 taught the debugging process: reproduce, narrow down, find the root cause, fix and verify. A debugger is the fastest tool for the "narrow down" and "root cause" steps.

## Why it matters
With `console.log` you guess what to print, re-run, and guess again. With a debugger you stop once and can inspect everything, including values you did not think to print. Conditional breakpoints find the one bad item in a loop of thousands. The call stack shows where a wrong value came from. The same skills work in front-end code, back-end code and tests.

## A small example
```js
function applyDiscount(cart, code) {
  const rate = lookupRate(code);       // set a breakpoint here (click the line number)
  return cart.total * (1 - rate);
}
```
Paused on that line, you can:
- hover `cart` and `code` to see their values, or type `cart.items.length` in the console
- **step over** to run `lookupRate` and see what `rate` became
- **step into** to go inside `lookupRate` instead
- look at the **call stack** to see who called `applyDiscount`, and click that frame to see its variables

In a loop over 5,000 carts, right-click the breakpoint and add the condition `cart.id === 'c-4812'` so it only stops for the cart from the bug report. A **logpoint** with `rate is {rate}` prints without stopping.

To debug Node: `node --inspect-brk server.js`, then open `chrome://inspect` in Chrome, or use a VS Code launch configuration. To debug tests: `node --inspect-brk --test`, or the "Debug test" link in your editor.

The full worked example is in `src/examples/17-debugger/walkthrough.md`.

## Key terms
- **Breakpoint**: a line where execution pauses. The `debugger;` statement does the same from code.
- **Conditional breakpoint**: pauses only when an expression is true.
- **Logpoint**: logs a message at a line without pausing or editing the code.
- **Step over / into / out**: run the current line / enter the function it calls / finish the current function.
- **Call stack**: the chain of function calls that led to the current line, newest on top.
- **Scope panel and watch expressions**: the variables visible at the paused line, and expressions re-evaluated at every step.
- **Source map**: maps compiled code (from TypeScript or a bundler) back to your original files so breakpoints work there.
- **Pause on exceptions**: stop at the line that throws, before the error travels up.

## Check your understanding
1. When would a conditional breakpoint save you more time than a normal one?
2. A wrong value shows up in function C. How does the call stack help you find out whether A or B produced it?
3. What is the difference between step over and step into?
4. Why can you set breakpoints in a `.ts` file even though the browser runs JavaScript?

## Further reading
- Chrome DevTools: Debug JavaScript https://developer.chrome.com/docs/devtools/javascript
- Chrome DevTools: Pause your code with breakpoints https://developer.chrome.com/docs/devtools/javascript/breakpoints
- Node.js: Debugging guide https://nodejs.org/en/learn/getting-started/debugging
- VS Code: Node.js debugging https://code.visualstudio.com/docs/nodejs/nodejs-debugging
