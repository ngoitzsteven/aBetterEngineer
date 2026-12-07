# Components and props

## What it is
A **component** is a reusable building block of UI: a bit of markup, its styles and its behaviour packaged together under one name, like `<user-card>`. You build pages by putting components inside other components, which forms a tree.

**Props** (properties) are a component's inputs. The parent passes data in, and the child renders it. Think of a component as a function: props are its arguments, the rendered UI is its return value.

## Why it matters
- **Reuse.** Write `<user-card>` once, use it for every user.
- **Predictability.** Data flows one way, from parent to child. If something on screen is wrong, you walk up the tree to find who passed the wrong value.
- **Every framework does this.** React, Vue, Angular, Svelte and Web Components all use the same idea.

## A small example
```tsx
import { Component, Prop, h } from '@stencil/core';

@Component({ tag: 'user-card', shadow: true })
export class UserCard {
  @Prop() name: string;
  @Prop() age: number;

  render() {
    return <p>{this.name} is {this.age} years old</p>;
  }
}
```
Used by a parent:
```tsx
<user-card name="Ada" age={36}></user-card>
```
Remove `@Prop()` and the parent's value never arrives: `this.name` stays `undefined`.

The full, commented worked example is in your project at `src/examples/01-props/user-card.tsx`. Run `npm start` and open http://localhost:3333/examples.html to see it running.

## Key terms
- **Component**: a class decorated with `@Component({ tag })` that renders UI.
- **JSX**: the HTML-like syntax inside `render()`. Curly braces `{ }` switch back to JavaScript.
- **Prop**: an input declared with `@Prop()`. Treat it as read-only inside the child.
- **Render**: turning the current data into what the user sees.

## Check your understanding
1. Who owns the data that a prop carries: the parent or the child?
2. What happens if a child declares a field without `@Prop()` and the parent sets it?
3. Why would two `<input>` elements on the same page with `id="task"` be a problem?

## Further reading
- Stencil: Properties https://stenciljs.com/docs/properties
- Stencil: Using JSX https://stenciljs.com/docs/templating-jsx
