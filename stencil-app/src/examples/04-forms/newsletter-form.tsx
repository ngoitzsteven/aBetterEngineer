// Example for lesson 4: Forms and user input
import { Component, Event, EventEmitter, State, h } from '@stencil/core';

@Component({ tag: 'ex-newsletter-form', shadow: true })
export class NewsletterForm {
  // CONTROLLED INPUT: state is the single source of truth for what is typed.
  @State() email = '';
  @State() message = '';
  @State() isError = false;

  @Event() subscribed: EventEmitter<string>;

  // onInput fires on every keystroke. Copy the input's value into state.
  private handleInput = (event: Event) => {
    this.email = (event.target as HTMLInputElement).value;
  };

  private handleSubmit = (event: Event) => {
    // 1. Stop the browser's default submit, which would reload the page.
    event.preventDefault();

    // 2. Validate. Clean the input first (trim), then check it.
    const email = this.email.trim();
    if (!/^[^\s@]+@[^\s@]+$/.test(email)) {
      this.isError = true;
      this.message = 'Please enter a valid email address.';
      return; // do not continue with bad data
    }

    // 3. Use the clean value, then reset the form.
    this.subscribed.emit(email);
    this.isError = false;
    this.message = `Thanks, ${email} is subscribed.`;
    this.email = '';
  };

  render() {
    return (
      // A real <form> + <button type="submit"> means Enter key submits for free.
      <form onSubmit={this.handleSubmit} noValidate>
        <label htmlFor="ex-email">Email</label>
        {/* value={...} makes the input show state, so clearing state clears the field. */}
        <input id="ex-email" type="email" value={this.email} onInput={this.handleInput} />
        <button type="submit">Subscribe</button>
        {/* role="alert" makes screen readers announce the message when it appears. */}
        {this.message && (
          <p role="alert" style={{ color: this.isError ? '#b00020' : 'green' }}>
            {this.message}
          </p>
        )}
      </form>
    );
  }
}
