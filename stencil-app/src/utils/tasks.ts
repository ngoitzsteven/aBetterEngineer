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

export function filterTasks(tasks: Task[], filter: Filter): Task[] {
  if (filter === 'active') return tasks.filter(t => !t.done);
  if (filter === 'done') return tasks.filter(t => t.done);
  return tasks;
}

export function countRemaining(tasks: Task[]): number {
  return tasks.filter(t => !t.done).length;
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
