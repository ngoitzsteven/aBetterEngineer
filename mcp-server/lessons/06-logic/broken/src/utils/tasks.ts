// Pure functions: no DOM, no network, no mutation of inputs.
// Given the same arguments they always return the same result.

export interface Task {
  id: number;
  title: string;
  done: boolean;
  /** 1 is the most important. */
  priority: number;
}

export type Filter = 'all' | 'active' | 'done';

/**
 * Returns the tasks to show for a filter:
 *   'all'    every task
 *   'active' tasks that are not done
 *   'done'   tasks that are done
 * Must not change the array it is given.
 */
export function filterTasks(tasks: Task[], filter: Filter): Task[] {
  // TODO (lesson 6)
  throw new Error(`filterTasks is not implemented yet (${tasks.length} tasks, filter "${filter}")`);
}

/** Returns how many tasks are not done yet. */
export function countRemaining(tasks: Task[]): number {
  // TODO (lesson 6)
  throw new Error(`countRemaining is not implemented yet (${tasks.length} tasks)`);
}

/** Returns a new array sorted by priority (1 first), then by title A to Z. */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => a.priority - b.priority || a.title.localeCompare(b.title));
}

export function toggleTask(tasks: Task[], id: number): Task[] {
  return tasks.map(t => (t.id === id ? { ...t, done: !t.done } : t));
}

export function createTask(tasks: Task[], title: string): Task {
  const nextId = tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
  return { id: nextId, title: title.trim(), done: false, priority: 2 };
}
