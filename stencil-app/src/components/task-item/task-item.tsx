import { Component, Event, EventEmitter, Prop, h } from '@stencil/core';
import type { Task } from '../../utils/tasks';

@Component({
  tag: 'task-item',
  styleUrl: 'task-item.css',
  shadow: true,
})
export class TaskItem {
  /** The task to display. Passed in by the parent. */
  @Prop() task: Task;

  /** Fired when the user ticks or unticks the checkbox. Detail is the task id. */
  @Event() taskToggled: EventEmitter<number>;

  private handleChange = () => {
    this.taskToggled.emit(this.task.id);
  };

  render() {
    const inputId = `task-${this.task.id}`;
    return (
      <li class={{ done: this.task.done }}>
        <input id={inputId} type="checkbox" checked={this.task.done} onChange={this.handleChange} />
        <label htmlFor={inputId}>{this.task.title}</label>
        <span class="priority">P{this.task.priority}</span>
      </li>
    );
  }
}
