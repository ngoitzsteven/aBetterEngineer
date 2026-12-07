# Accessibility and semantic HTML

## What it is
**Accessibility** (a11y) means people can use your app however they interact with a computer: mouse, keyboard only, screen reader, voice control, zoomed-in screens.

**Semantic HTML** means using the element that matches what something *is*: `<button>` for actions, `<a>` for links, `<h1>`–`<h6>` for headings, `<label>` for form fields, `<main>` and `<nav>` for page regions.

## Why it matters
- Native elements come with keyboard support and screen reader names for free. A `<div onClick>` looks like a button but cannot be reached with Tab or activated with Enter.
- Many users rely on it, and in many countries it is a legal requirement.
- Testing tools find elements the same way screen readers do (by role and label), so accessible apps are easier to test.

## A small example
Looks the same, behaves very differently:
```tsx
// Not accessible: not focusable, no keyboard, no role, no name.
<div class="btn" onClick={this.save}>Save</div>
<input placeholder="Email" />

// Accessible: focusable, Enter and Space work, announced correctly.
<button type="button" onClick={this.save}>Save</button>
<label htmlFor="email">Email</label>
<input id="email" />
```
ARIA adds meaning when no native element fits:
```tsx
<button type="button" aria-pressed="true">Bold</button>   {/* a toggle that is on */}
<p role="alert">Could not save.</p>                       {/* announced immediately */}
```
Rule one of ARIA: if a native element does the job, use it instead.

The full, commented worked example is in your project at `src/examples/10-accessibility/toolbar-example.tsx`. Run `npm start` and open http://localhost:3333/examples.html to see it running.

## Key terms
- **Screen reader**: software that reads the page aloud (VoiceOver, NVDA, JAWS).
- **Accessible name**: what a screen reader calls an element, usually from its text or `<label>`.
- **Landmark**: a region like `<main>`, `<nav>`, `<header>` that users can jump between.
- **ARIA**: attributes (`aria-*`, `role`) that add meaning for assistive technology.
- **Focus**: which element receives keyboard input. Tab moves it.

## Check your understanding
1. Why is a placeholder not a replacement for a label?
2. What do you lose by putting `onClick` on a `<div>` instead of using a `<button>`?
3. When should you reach for ARIA?

## Further reading
- MDN: HTML: A good basis for accessibility https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/HTML
- W3C: WAI-ARIA Authoring Practices https://www.w3.org/WAI/ARIA/apg/
