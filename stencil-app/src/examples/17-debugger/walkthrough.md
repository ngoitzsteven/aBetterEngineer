# Example for lesson 17: Using a debugger

A walkthrough of one bug in a small invoice script, using the three debugger moves from the lesson.
The lesson's lab (labs/debugger) has different bugs that need the same moves.

```js
// invoice.js
import { orders } from './orders.js'; // 500 orders

export function lineTotal(line) {
  return line.qty * line.unitPrice + line.shipping;
}

export function orderTotal(order) {
  return order.lines.reduce((sum, line) => sum + lineTotal(line), 0);
}

export function invoiceTotal(list) {
  return list.reduce((sum, order) => sum + orderTotal(order), 0);
}

console.log(invoiceTotal(orders)); // prints "48213.55.00102..." instead of a number
```

## Starting the debugger

VS Code: open the folder, click in the gutter to the left of a line number to set a breakpoint (a red dot),
open Run and Debug, and start "Node.js" (or add a launch configuration like the lab's `.vscode/launch.json`).

Chrome: run `node --inspect-brk invoice.js`. `--inspect-brk` pauses before the first line. Open
`chrome://inspect`, click "inspect", and use the Sources panel exactly like for a web page.

Browser code (like the Stencil app): open DevTools, Sources panel, press Ctrl+P (Cmd+P on a Mac) and type the
file name. Source maps let you set breakpoints in the original `.tsx` files.

## Move 1: a conditional breakpoint in a loop

The total is a string, so somewhere a number was added to a string. Stopping on every one of 500 orders is
useless, so right-click the line in `orderTotal`, choose "Add conditional breakpoint", and enter:

```js
typeof lineTotal(line) !== 'number' || Number.isNaN(lineTotal(line))
```

It pauses on order 318. Hover `line`: `{ qty: 2, unitPrice: 40, shipping: "5.00" }`. Shipping is a string, so
`80 + "5.00"` is the string `"805.00"`, and every `+` after it joins text instead of adding.

Tip: a **logpoint** with the message `order {order.id}: {orderTotal(order)}` prints every total without stopping.

## Move 2: climb the call stack

Paused inside `lineTotal`, the Call Stack panel shows:

```
lineTotal      invoice.js:5      <- you are here
(anonymous)    invoice.js:9      the reduce callback in orderTotal
orderTotal     invoice.js:9
(anonymous)    invoice.js:13
invoiceTotal   invoice.js:13
(module)       invoice.js:16
```

Click the `orderTotal` frame: its `order` shows `{ id: 318, source: 'csv-import', ... }`. Only imported orders
have string shipping costs, so the root cause is the CSV import, not this file. Fixing it there (convert with
`Number()` when importing) fixes every caller; a `Number()` here would only hide it.

## Move 3: debug the failing test

```js
// invoice.test.js
test('totals an order', () => {
  assert.equal(orderTotal({ lines: [{ qty: 2, unitPrice: 40, shipping: 5 }, { qty: 1, unitPrice: 0.5, shipping: 0 }] }), 85.5);
});
```

Run it under the debugger: `node --inspect-brk --test invoice.test.js`, or the "Debug" link above the test in
VS Code. Set a breakpoint on the `assert` line, **step into** `orderTotal`, then **step into** `lineTotal` for
each line and watch `sum` in the Variables panel. If a value is not what the test expected, you can see the exact
step where the assumption breaks.

## Controls

| Action | VS Code | Chrome DevTools |
|---|---|---|
| Continue | F5 | F8 |
| Step over | F10 | F10 |
| Step into | F11 | F11 |
| Step out | Shift+F11 | Shift+F11 |
| Pause on exceptions | Breakpoints panel: "Uncaught Exceptions" | Breakpoints pane: "Pause on uncaught exceptions" |
