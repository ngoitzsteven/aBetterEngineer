// Example for lesson 3: Events, the CHILD side.
import { Component, Event, EventEmitter, Prop, h } from '@stencil/core';

@Component({ tag: 'ex-star-rating', shadow: true })
export class StarRating {
  // The current value comes DOWN from the parent as a prop...
  @Prop() value = 0;

  // ...and the user's choice goes UP as an event. The generic type is the
  // type of event.detail the parent will receive.
  @Event() rated: EventEmitter<number>;

  render() {
    return (
      <div>
        {[1, 2, 3, 4, 5].map(n => (
          // The child does NOT change `value` itself. It announces what happened,
          // and the parent (who owns the data) decides what to do.
          <button type="button" aria-pressed={String(n <= this.value)} onClick={() => this.rated.emit(n)}>
            {n <= this.value ? '*' : '-'}
          </button>
        ))}
      </div>
    );
  }
}
