// Small helpers for the task board that depend on how JavaScript itself behaves:
// scope, closures, `this`, copying and truthiness.
import type { Task } from './tasks';

/**
 * One click handler per task. Each handler returns the id of ITS task.
 * `let` creates a new binding for every loop iteration, so each closure keeps its own `i`.
 */
export function makeClickHandlers(tasks: Task[]): Array<() => number> {
  const handlers: Array<() => number> = [];
  for (let i = 0; i < tasks.length; i++) {
    handlers.push(() => tasks[i].id);
  }
  return handlers;
}

/** Counts how many tasks were viewed. */
export class ViewCounter {
  count = 0;

  view(_task: Task) {
    this.count++;
  }
}

/**
 * Marks every task as viewed. The arrow function keeps `counter` as `this` inside view().
 * Passing `counter.view` on its own would detach the method from its object.
 */
export function viewAll(tasks: Task[], counter: ViewCounter): number {
  tasks.forEach(task => counter.view(task));
  return counter.count;
}

export interface EditableTask extends Task {
  tags: string[];
}

/**
 * A draft copy for the edit dialog. Changing the draft, including its tags, must not change the original
 * until the user saves. structuredClone copies nested arrays and objects too (a deep copy).
 */
export function draftFrom(task: EditableTask): EditableTask {
  return structuredClone(task);
}

/**
 * "P0", "P1", ... or "No priority" when priority is missing.
 * 0 is a real priority, so compare with null/undefined instead of relying on truthiness.
 */
export function priorityLabel(priority: number | null | undefined): string {
  if (priority === null || priority === undefined) return 'No priority';
  return `P${priority}`;
}
