// Small helpers for the task board that depend on how JavaScript itself behaves:
// scope, closures, `this`, copying and truthiness.
import type { Task } from './tasks';

/**
 * One click handler per task. Each handler returns the id of ITS task.
 */
export function makeClickHandlers(tasks: Task[]): Array<() => number> {
  const handlers: Array<() => number> = [];
  for (var i = 0; i < tasks.length; i++) {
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

/** Marks every task as viewed. */
export function viewAll(tasks: Task[], counter: ViewCounter): number {
  tasks.forEach(counter.view);
  return counter.count;
}

export interface EditableTask extends Task {
  tags: string[];
}

/**
 * A draft copy for the edit dialog. Changing the draft, including its tags, must not change the original
 * until the user saves.
 */
export function draftFrom(task: EditableTask): EditableTask {
  return { ...task };
}

/** "P0", "P1", ... or "No priority" when priority is missing. */
export function priorityLabel(priority: number | null | undefined): string {
  if (!priority) return 'No priority';
  return `P${priority}`;
}
