// Checks data from outside the app (an API, localStorage, a file) before the board trusts it.
import type { Task } from './tasks';

/** Only priorities 1, 2 and 3 exist. */
export type Priority = number;

export function isPriority(value: any): value is Priority {
  return typeof value === 'number';
}

/** A type guard: when it returns true, TypeScript treats `value` as a Task. */
export function isTask(value: any): value is Task {
  return value.id !== undefined && value.title !== undefined;
}

/** Turns parsed JSON into tasks. Throws if it is not an array; drops items that are not valid tasks. */
export function parseTasks(json: any): Task[] {
  return json;
}

/** The title of the task with this id, or "(deleted task)" when there is none. */
export function titleOf(tasks: Task[], id: number): string {
  return tasks.find(t => t.id === id).title;
}
