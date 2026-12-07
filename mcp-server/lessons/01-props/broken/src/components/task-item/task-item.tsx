import { Component, Event, EventEmitter, h } from '@stencil/core';
import type { Task } from '../../utils/tasks';

@Component({
  tag: 'task-item',
  styleUrl: 'task-item.css',
  shadow: true,
})
export class TaskItem {
  // TODO (lesson 1): the parent renders <task-item task={task}>, but this
  // component never receives it. Turn this into a real input.
  task: Task;

  /** Fired when the user ticks or unticks the checkbox. Detail is the task id. */
  @Event() taskToggled: EventEmitter<number>;

  private handleChange = () => {
    this.taskToggled.emit(this.task.id);
  };

  render() {
    // TODO (lesson 1): render the real task instead of placeholder text.
    return (
      <li>
        <input id="task" type="checkbox" onChange={this.handleChange} />
        <label htmlFor="task">Task title goes here</label>
      </li>
    );
  }
}
