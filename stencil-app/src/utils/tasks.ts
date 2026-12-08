// Pure functions: no DOM, no network, no mutation of inputs.
// Given the same arguments they always return the same result.

/** One item on the task board. */
export interface Task {
  /** Unique id. New tasks get the highest existing id plus one. */
  id: number;
  title: string;
  done: boolean;
  /** 1 is the most important. */
  priority: number;
}

/** Which tasks the board shows: everything, only open tasks, or only finished ones. */
export type Filter = 'all' | 'active' | 'done';

/**
 * Selects the tasks to show for a filter.
 *
 * @param tasks - All tasks on the board. Not modified.
 * @param filter - `'active'` for open tasks, `'done'` for finished tasks, `'all'` for every task.
 * @returns The matching tasks. For `'all'` this is the same array that was passed in, so copy it before sorting.
 */
export function filterTasks(tasks: Task[], filter: Filter): Task[] {
  if (filter === 'active') return tasks.filter(t => !t.done);
  if (filter === 'done') return tasks.filter(t => t.done);
  return tasks;
}

/**
 * Counts the tasks that are not done yet, for the "N remaining" label.
 *
 * @param tasks - All tasks on the board.
 * @returns The number of open tasks; 0 for an empty list.
 */
export function countRemaining(tasks: Task[]): number {
  return tasks.filter(t => !t.done).length;
}

/**
 * Orders tasks for display: priority 1 first, and tasks with the same priority by title, A to Z.
 *
 * @param tasks - The tasks to sort. Not modified.
 * @returns A new, sorted array.
 * @example
 * sortTasks([{ id: 1, title: 'b', done: false, priority: 2 }, { id: 2, title: 'a', done: false, priority: 1 }]).map(t => t.id);
 * // [2, 1]
 */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => a.priority - b.priority || a.title.localeCompare(b.title));
}

/**
 * Marks a task done, or not done again.
 *
 * @param tasks - All tasks. Not modified.
 * @param id - The id of the task to flip. Other tasks are returned unchanged (same objects).
 * @returns A new array with the matching task replaced by an updated copy.
 */
export function toggleTask(tasks: Task[], id: number): Task[] {
  return tasks.map(t => (t.id === id ? { ...t, done: !t.done } : t));
}

/**
 * Builds a new task. It does not add it to the list: the caller decides what to do with it.
 *
 * @param tasks - The existing tasks, used to pick an id that is not taken.
 * @param title - What the user typed. Leading and trailing spaces are removed.
 * @returns A task with the next id, the trimmed title, `done: false` and priority 2.
 * @example
 * createTask([{ id: 4, title: 'x', done: false, priority: 2 }], '  Buy milk ');
 * // { id: 5, title: 'Buy milk', done: false, priority: 2 }
 */
export function createTask(tasks: Task[], title: string): Task {
  const nextId = tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
  return { id: nextId, title: title.trim(), done: false, priority: 2 };
}
