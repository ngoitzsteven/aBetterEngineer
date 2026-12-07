import { Component, Listen, State, h } from '@stencil/core';
import { loadTasks } from '../../services/api';
import { Filter, Task, countRemaining, createTask, filterTasks, sortTasks } from '../../utils/tasks';
import { openByPriority, summarize } from '../../utils/stats';

@Component({
  tag: 'task-board',
  styleUrl: 'task-board.css',
  shadow: true,
})
export class TaskBoard {
  // TODO (lesson 2): the screen never updates when this changes. Why?
  tasks: Task[] = [];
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
    // TODO (lesson 2): this edits the task object in place.
    const task = this.tasks.find(t => t.id === event.detail);
    task.done = !task.done;
  }

  @Listen('taskAdded')
  onTaskAdded(event: CustomEvent<string>) {
    // TODO (lesson 2): this edits the array in place.
    this.tasks.push(createTask(this.tasks, event.detail));
  }

  private renderFilterButton(filter: Filter, label: string) {
    return (
      <button type="button" aria-pressed={String(this.filter === filter)} onClick={() => (this.filter = filter)}>
        {label}
      </button>
    );
  }

  render() {
    if (this.loading) {
      return <p>Loading tasks...</p>;
    }
    if (this.error) {
      return <p role="alert">Could not load tasks. {this.error}</p>;
    }

    const visible = sortTasks(filterTasks(this.tasks, this.filter));

    return (
      <main>
        <h1>Task Board</h1>
        <task-form></task-form>
        <nav aria-label="Filter tasks">
          {this.renderFilterButton('all', 'All')}
          {this.renderFilterButton('active', 'Active')}
          {this.renderFilterButton('done', 'Done')}
        </nav>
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
      </main>
    );
  }
}
