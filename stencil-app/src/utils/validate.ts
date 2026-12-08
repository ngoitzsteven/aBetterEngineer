// Checks data from outside the app (an API, localStorage, a file) before the board trusts it.
// TypeScript only checks code at compile time. At run time, JSON can be anything, so we type it
// `unknown` and narrow it step by step until TypeScript (and we) know it is a Task.
import type { Task } from './tasks';

/** Only these priorities exist. A literal union makes any other value a compile error. */
export type Priority = 1 | 2 | 3;

export function isPriority(value: unknown): value is Priority {
  return value === 1 || value === 2 || value === 3;
}

/** A type guard: when it returns true, TypeScript treats `value` as a Task. */
export function isTask(value: unknown): value is Task {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'number' && typeof v.title === 'string' && typeof v.done === 'boolean' && isPriority(v.priority);
}

/** Turns parsed JSON into tasks. Throws if it is not an array; drops items that are not valid tasks. */
export function parseTasks(json: unknown): Task[] {
  if (!Array.isArray(json)) throw new Error('Expected an array of tasks');
  return json.filter(isTask);
}

/** The title of the task with this id, or "(deleted task)" when there is none. find() can return undefined. */
export function titleOf(tasks: Task[], id: number): string {
  const task = tasks.find(t => t.id === id);
  return task ? task.title : '(deleted task)';
}
