# Events: child to parent

## What it is
Props send data **down** the tree. **Events** send messages **up**. When something happens inside a child (a click, a selection), the child announces it, and a parent that cares responds.

In the browser, events are how all UI interaction works: `click`, `input`, `submit`. Components can create their own **custom events** with whatever name and data they need.

## Why it matters
A child should not change data it does not own. If a `<star-rating>` directly edited the product list, any component could change anything and bugs become impossible to trace. Instead the child says "the user picked 4 stars", and the owner of the data decides what to do.

This is the "data down, events up" pattern, and it keeps ownership clear: exactly one component owns each piece of state.

## A small example
Child:
```tsx
@Component({ tag: 'star-rating', shadow: true })
export class StarRating {
  @Event() rated: EventEmitter<number>;

  render() {
    return [1, 2, 3, 4, 5].map(n => (
      <button type="button" onClick={() => this.rated.emit(n)}>{n}</button>
    ));
  }
}
```
Parent, two ways to listen:
```tsx
// 1. A decorated method
@Listen('rated')
onRated(event: CustomEvent<number>) {
  this.rating = event.detail;
}

// 2. Inline in JSX
<star-rating onRated={e => (this.rating = e.detail)}></star-rating>
```

The full, commented worked example is in your project at `src/examples/03-events/star-rating.tsx and src/examples/03-events/rating-panel.tsx`. Run `npm start` and open http://localhost:3333/examples.html to see it running.

## Key terms
- **Event**: a named message that something happened.
- **EventEmitter**: what `@Event()` gives you; call `.emit(value)` to fire it.
- **detail**: the data attached to a custom event (`event.detail`).
- **Bubbling**: events travel up through ancestor elements, so a parent can hear its children.
- **Listener / handler**: the function that runs when the event fires.

## Check your understanding
1. Why should a child emit an event instead of changing the parent's data directly?
2. Where does the value you pass to `.emit(value)` show up in the listener?
3. Which component should own the list of tasks: the board or each item?

## Further reading
- Stencil: Events https://stenciljs.com/docs/events
- MDN: CustomEvent https://developer.mozilla.org/en-US/docs/Web/API/CustomEvent
