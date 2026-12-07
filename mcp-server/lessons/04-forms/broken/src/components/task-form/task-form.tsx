import { Component, Event, EventEmitter, State, h } from '@stencil/core';

@Component({
  tag: 'task-form',
  styleUrl: 'task-form.css',
  shadow: true,
})
export class TaskForm {
  /** What the user has typed so far. */
  @State() text = '';
  @State() error = '';

  /** Fired with the new task title when the form is submitted. */
  @Event() taskAdded: EventEmitter<string>;

  // TODO (lesson 4): keep `text` in sync with what the user types.

  private handleSubmit = () => {
    // TODO (lesson 4): the page reloads, empty titles get added, and the input never clears.
    this.taskAdded.emit(this.text);
  };

  render() {
    return (
      <form onSubmit={this.handleSubmit}>
        <label htmlFor="new-task">New task</label>
        <input id="new-task" type="text" />
        <button type="submit">Add</button>
        {this.error && <p role="alert" class="error">{this.error}</p>}
      </form>
    );
  }
}
