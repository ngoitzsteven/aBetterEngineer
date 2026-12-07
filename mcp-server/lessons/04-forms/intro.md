# Forms and user input

## What it is
Forms are how users give data to an app: sign-up pages, search boxes, comment fields. Handling them well comes down to three things:

1. **Reading input** as the user types.
2. **Submitting** without the browser reloading the page.
3. **Validating** the data and telling the user what is wrong.

## Why it matters
Most user-facing bugs live in forms: duplicate submits, blank entries, lost input, confusing errors. And input is the main way bad data gets into a system, so validation is also a security and data-quality habit you will repeat on the back end.

## A small example
A **controlled input**: state is the single source of truth, and the input always shows it.
```tsx
@Component({ tag: 'newsletter-form', shadow: true })
export class NewsletterForm {
  @State() email = '';
  @State() message = '';

  private onInput = (e: Event) => {
    this.email = (e.target as HTMLInputElement).value;
  };

  private onSubmit = (e: Event) => {
    e.preventDefault();                    // stop the page reload
    if (!this.email.includes('@')) {
      this.message = 'Please enter a valid email.';
      return;
    }
    this.message = 'Thanks for subscribing!';
    this.email = '';                       // clear the field
  };

  render() {
    return (
      <form onSubmit={this.onSubmit}>
        <label htmlFor="email">Email</label>
        <input id="email" value={this.email} onInput={this.onInput} />
        <button type="submit">Subscribe</button>
        {this.message && <p role="alert">{this.message}</p>}
      </form>
    );
  }
}
```

The full, commented worked example is in your project at `src/examples/04-forms/newsletter-form.tsx`. Run `npm start` and open http://localhost:3333/examples.html to see it running.

## Key terms
- **Controlled input**: an input whose `value` comes from state and whose changes update state.
- **onInput**: fires on every keystroke. `onChange` on a text input fires only when it loses focus.
- **Submit event**: fired by a `<form>` when the user presses Enter or clicks a submit button.
- **preventDefault()**: cancels the browser's default action (here, navigating or reloading).
- **Validation**: checking input before using it. `trim()` removes leading and trailing spaces.

## Check your understanding
1. What does the browser do by default when a form is submitted?
2. Why use a `<form>` with a submit button instead of a button with `onClick`?
3. Why trim the value before checking if it is empty?

## Further reading
- MDN: Client-side form validation https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation
- MDN: Event.preventDefault() https://developer.mozilla.org/en-US/docs/Web/API/Event/preventDefault
