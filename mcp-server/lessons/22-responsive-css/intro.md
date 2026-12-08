# Responsive layout and modern CSS

## What it is
Responsive design means one page that adapts to any screen: a phone held upright, a tablet, a laptop, a wide monitor. Modern CSS has the tools built in:

- **CSS Grid** for two-dimensional layouts (rows and columns), and **flexbox** for one direction.
- **Media queries** (`@media (min-width: 48rem)`) to change styles at a screen size, and **container queries** to change them by the size of a component's own box.
- **Relative units** like `rem`, `%`, `fr` and `clamp()` instead of fixed pixels.
- **Custom properties** (`--bg: white`) as design tokens, which also make themes and dark mode simple.

Lesson 5 introduced the box model, flexbox and custom properties. This lesson is about layout at different sizes and keeping a stylesheet maintainable.

## Why it matters
Most web traffic is on phones. A layout built for one desktop width overflows, forces sideways scrolling, or shrinks text until it is unreadable. Meanwhile stylesheets rot through "specificity wars", where each fix needs a longer selector or another `!important`, until nobody can change anything safely. Tokens and flat selectors keep CSS easy to change for years.

## A small example
```css
:root { --gap: 1rem; --text: #111; --bg: #fff; }
@media (prefers-color-scheme: dark) { :root { --text: #eee; --bg: #111; } }

.gallery {
  display: grid;
  gap: var(--gap);                        /* phones: one column */
  color: var(--text);
  background: var(--bg);
}
@media (min-width: 40rem) {
  .gallery { grid-template-columns: repeat(2, 1fr); }   /* tablets */
}
@media (min-width: 64rem) {
  .gallery { grid-template-columns: repeat(4, 1fr); }   /* desktops */
}

h1 { font-size: clamp(1.5rem, 1rem + 3vw, 3rem); }       /* fluid, with limits */

/* Specificity: (ids, classes, elements). Higher wins; a tie goes to the later rule. */
.card .title { }          /* 0,2,0 */
.title { }                /* 0,1,0: loses to the one above, whatever the order */
```
The full worked example is in `src/examples/22-responsive-css/pricing.css`.

## Key terms
- **Mobile first**: base styles for small screens, `min-width` queries to enhance for larger ones.
- **Breakpoint**: a width where the layout changes. Pick it where the content breaks, not for a device.
- **Grid track, `fr`, `repeat()`, `minmax()`**: a row or column, a share of free space, a shorthand, a size range.
- **`rem` / `em` / `vw`**: relative to the root font size / the element's font size / 1% of viewport width.
- **Cascade and specificity**: how the browser picks between conflicting rules: importance, layer, specificity, then order.
- **Design token**: a named value (colour, space, radius) used everywhere instead of raw values.
- **Container query**: `@container (min-width: ...)` styles a component by its container's size.

## Check your understanding
1. Why is `max-width: 64rem` safe on a phone while `width: 960px` is not?
2. When would you pick Grid over flexbox?
3. `.nav a.active` and `a.active` both set `color`. Which wins, and why might `!important` make the next change harder?
4. With tokens in place, why does dark mode need only a few lines?

## Further reading
- MDN: CSS grid layout https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout
- MDN: Responsive design https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design
- MDN: Specificity https://developer.mozilla.org/en-US/docs/Web/CSS/Specificity
- MDN: prefers-color-scheme https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme
- web.dev: Learn CSS https://web.dev/learn/css
