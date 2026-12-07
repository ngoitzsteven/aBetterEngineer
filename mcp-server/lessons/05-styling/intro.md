# Styling: Shadow DOM, flexbox and custom properties

## What it is
CSS decides how things look and where they sit. Three tools cover most component styling:

- **Shadow DOM** gives each component its own private DOM and CSS. Styles inside do not leak out, and page styles do not leak in.
- **Flexbox** lays items out in a row or column, with control over spacing and alignment.
- **CSS custom properties** (CSS variables) store a value once and reuse it, and they can be passed into shadow roots on purpose.

## Why it matters
Without encapsulation, one team's `button { color: red }` breaks another team's page. Shadow DOM prevents that. Flexbox replaces most old layout hacks. Custom properties are how design systems offer themes: one place to change a colour for the whole app.

## A small example
```css
/* profile-card.css */
:host {
  display: block;                  /* custom elements are inline by default */
  --accent: #2563eb;               /* a custom property with a default */
}

.row {
  display: flex;                   /* children sit in a row */
  align-items: center;             /* vertically centred */
  gap: 0.75rem;                    /* space between children */
}

.badge {
  margin-left: auto;               /* push to the far right */
  color: var(--accent, blue);      /* use the variable, with a fallback */
}
```
A page can theme it without touching the component's CSS:
```css
profile-card { --accent: hotpink; }
```

The full, commented worked example is in your project at `src/examples/05-styling/profile-card.css`. Run `npm start` and open http://localhost:3333/examples.html to see it running.

## Key terms
- **:host**: selects the component's own element from inside its shadow CSS.
- **Encapsulation**: styles scoped to one component.
- **Main axis / cross axis**: in a flex row, horizontal / vertical. `justify-content` works on the main axis, `align-items` on the cross axis.
- **gap**: space between flex or grid items, without margins.
- **Custom property**: a variable whose name starts with `--`, read with `var(--name, fallback)`. It inherits through shadow boundaries.

## Check your understanding
1. Why do most components set `:host { display: block; }`?
2. Your shadow CSS cannot see the page's `.muted` class. How can a parent still control a child's colour?
3. Which flexbox property pushes one item to the end of the row?

## Further reading
- MDN: Basic concepts of flexbox https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Basic_concepts
- MDN: Using CSS custom properties https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties
- Stencil: Styling https://stenciljs.com/docs/styling
