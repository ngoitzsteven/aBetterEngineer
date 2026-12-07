# State and immutability

## What it is
**State** is data that a component owns and that changes while the app runs: what the user typed, which tab is open, the list of items. When state changes, the component re-renders so the screen matches the data.

**Immutability** means you never change existing data in place. To update, you build a new value with the change and replace the old one.

## Why it matters
Frameworks need to know *when* to re-render. Stencil re-renders when you **assign** to a `@State()` field, and it compares by reference. Pushing to an array or editing an object keeps the same reference, so nothing looks changed and the screen goes stale.

Immutable updates also make bugs easier to find: a value never changes behind your back, and you can compare "before" and "after".

## A small example
```tsx
@Component({ tag: 'shopping-cart', shadow: true })
export class ShoppingCart {
  @State() items: string[] = [];

  addBad(item: string) {
    this.items.push(item);           // same array: Stencil cannot see a change
  }

  addGood(item: string) {
    this.items = [...this.items, item]; // new array: triggers a render
  }
}
```
Common immutable patterns:
```ts
list = [...list, newItem];                                  // add
list = list.filter(x => x.id !== id);                       // remove
list = list.map(x => (x.id === id ? { ...x, qty: 2 } : x)); // update one
```

The full, commented worked example is in your project at `src/examples/02-state/shopping-cart.tsx`. Run `npm start` and open http://localhost:3333/examples.html to see it running.

## Key terms
- **State**: component-owned data marked with `@State()`.
- **Re-render**: running `render()` again after state changes.
- **Reference**: the identity of an object or array. `[1] === [1]` is false: two different references.
- **Mutation**: changing an object or array in place (`push`, `splice`, `obj.x = 1`).
- **Spread syntax**: `...` copies the items of an array or the fields of an object into a new one.

## Check your understanding
1. Why does `this.items.push(x)` not update the screen, but `this.items = [...this.items, x]` does?
2. What is the difference between a prop and state?
3. Which array methods return a new array, and which change the original?

## Further reading
- Stencil: State https://stenciljs.com/docs/state
- MDN: Spread syntax https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Spread_syntax
