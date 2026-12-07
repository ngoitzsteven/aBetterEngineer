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

  private handleInput = (event: Event) => {
    this.text = (event.target as HTMLInputElement).value;
  };

  private handleSubmit = (event: Event) => {
    event.preventDefault();
    const title = this.text.trim();
    if (!title) {
      this.error = 'Please enter a task title.';
      return;
    }
    this.taskAdded.emit(title);
    this.text = '';
    this.error = '';
  };

  // TODO (lesson 10): this form only works with a mouse, and the input has no name for screen readers.
  render() {
    return (
      <form onSubmit={this.handleSubmit}>
        <input type="text" placeholder="New task" value={this.text} onInput={this.handleInput} />
        <div class="button" onClick={this.handleSubmit}>Add</div>
        {this.error && <p class="error">{this.error}</p>}
      </form>
    );
  }
}
