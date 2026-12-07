// Example for lesson 1: Components and props
// Open examples.html in the dev server to see it running.
import { Component, Prop, h } from '@stencil/core';

// @Component turns a class into a custom element. `tag` is the HTML name
// (it must contain a dash), and shadow: true gives it private DOM and CSS.
@Component({ tag: 'ex-user-card', shadow: true })
export class UserCard {
  // @Prop() declares an INPUT. The parent sets it as an attribute or property:
  //   <ex-user-card name="Ada" age={36}></ex-user-card>
  // Without @Prop(), the parent's value would never reach this field.
  @Prop() name: string;
  @Prop() age: number;

  // Props can have defaults for when the parent leaves them out.
  @Prop() role = 'Member';

  // render() runs whenever a prop or state value changes.
  // It returns JSX: HTML-like syntax where { } switches back to JavaScript.
  render() {
    // Props are READ-ONLY here. Do not write `this.name = ...`; the parent owns it.
    return (
      <article>
        <h3>{this.name}</h3>
        <p>
          {this.age} years old, {this.role}
        </p>
      </article>
    );
  }
}
