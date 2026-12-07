// Example for lesson 3: Events, the PARENT side.
import { Component, Listen, State, h } from '@stencil/core';

@Component({ tag: 'ex-rating-panel', shadow: true })
export class RatingPanel {
  // The parent OWNS the rating.
  @State() rating = 0;
  @State() log: string[] = [];

  // Way 1: @Listen hears the event as it bubbles up from any child.
  // event.detail is the number the child passed to .emit().
  @Listen('rated')
  onRated(event: CustomEvent<number>) {
    this.rating = event.detail;
  }

  render() {
    return (
      <section>
        {/* Data down: pass the current value as a prop. */}
        <ex-star-rating value={this.rating}></ex-star-rating>

        {/* Way 2: an inline handler. Stencil maps the `rated` event to `onRated`. */}
        <ex-star-rating
          value={this.rating}
          onRated={e => (this.log = [...this.log, `Second widget picked ${e.detail}`])}
        ></ex-star-rating>

        <p>Rating: {this.rating} / 5</p>
        <ul>
          {this.log.map(line => (
            <li>{line}</li>
          ))}
        </ul>
      </section>
    );
  }
}
