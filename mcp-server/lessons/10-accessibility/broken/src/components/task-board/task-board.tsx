import { Component, Listen, State, h } from '@stencil/core';
import { loadTasks } from '../../services/api';
import { Filter, Task, countRemaining, createTask, filterTasks, sortTasks, toggleTask } from '../../utils/tasks';
import { openByPriority, summarize } from '../../utils/stats';

@Component({
  tag: 'task-board',
  styleUrl: 'task-board.css',
  shadow: true,
})
export class TaskBoard {
  @State() tasks: Task[] = [];
  @State() filter: Filter = 'all';
  @State() loading = true;
  @State() error = '';

  async componentWillLoad() {
    try {
      this.tasks = await loadTasks();
    } catch (err) {
      this.error = (err as Error).message;
    } finally {
      this.loading = false;
    }
  }

  @Listen('taskToggled')
  onTaskToggled(event: CustomEvent<number>) {
    this.tasks = toggleTask(this.tasks, event.detail);
  }

  @Listen('taskAdded')
  onTaskAdded(event: CustomEvent<string>) {
    this.tasks = [...this.tasks, createTask(this.tasks, event.detail)];
  }

  private renderFilterButton(filter: Filter, label: string) {
    return (
      <span class={{ filter: true, active: this.filter === filter }} onClick={() => (this.filter = filter)}>
        {label}
      </span>
    );
  }

  // TODO (lesson 10): keyboard and screen reader users cannot use this board.
  render() {
    if (this.loading) {
      return <p>Loading tasks...</p>;
    }
    if (this.error) {
      return <p class="error">Could not load tasks. {this.error}</p>;
    }

    const visible = sortTasks(filterTasks(this.tasks, this.filter));

    return (
      <div>
        <div class="title">Task Board</div>
        <task-form></task-form>
        <div class="filters">
          {this.renderFilterButton('all', 'All')}
          {this.renderFilterButton('active', 'Active')}
          {this.renderFilterButton('done', 'Done')}
        </div>
        <ul>
          {visible.map(task => (
            <task-item key={task.id} task={task}></task-item>
          ))}
        </ul>
        <p class="remaining">{countRemaining(this.tasks)} remaining</p>
        <p class="summary">{summarize(this.tasks).percentDone}% done</p>
        <ul class="open-by-priority">
          {openByPriority(this.tasks).map(line => (
            <li>{line}</li>
          ))}
        </ul>
      </div>
    );
  }
}
