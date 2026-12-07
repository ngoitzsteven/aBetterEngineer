import { Component, Prop, h } from '@stencil/core';
import type { Task } from '../../utils/tasks';

@Component({
  tag: 'task-item',
  styleUrl: 'task-item.css',
  shadow: true,
})
export class TaskItem {
  /** The task to display. Passed in by the parent. */
  @Prop() task: Task;

  // TODO (lesson 3): tell the parent when the checkbox changes.

  render() {
    const inputId = `task-${this.task.id}`;
    return (
      <li class={{ done: this.task.done }}>
        <input id={inputId} type="checkbox" checked={this.task.done} />
        <label htmlFor={inputId}>{this.task.title}</label>
        <span class="priority">P{this.task.priority}</span>
      </li>
    );
  }
}
