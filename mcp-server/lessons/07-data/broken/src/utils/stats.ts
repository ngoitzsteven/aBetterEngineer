// Data manipulation helpers used by the board's summary line.
// Pure functions: they return new data and never change their input.
import type { Task } from './tasks';

export interface Summary {
  total: number;
  done: number;
  remaining: number;
  /** Whole-number percentage of tasks done, 0 when there are no tasks. */
  percentDone: number;
}

/**
 * TODO (lesson 7): count the tasks.
 * Example: 3 tasks, 1 done  ->  { total: 3, done: 1, remaining: 2, percentDone: 33 }
 * Empty list                ->  { total: 0, done: 0, remaining: 0, percentDone: 0 }
 */
export function summarize(tasks: Task[]): Summary {
  throw new Error(`summarize is not implemented yet (${tasks.length} tasks)`);
}

/**
 * TODO (lesson 7): group tasks by priority.
 * Example: [A(P1), B(P2), C(P1)]  ->  { 1: [A, C], 2: [B] }
 * Only priorities that have tasks appear. Keep the original order inside each group.
 */
export function groupByPriority(tasks: Task[]): Record<number, Task[]> {
  throw new Error(`groupByPriority is not implemented yet (${tasks.length} tasks)`);
}

/**
 * TODO (lesson 7): one line per priority, listing the titles of tasks that are NOT done.
 * Lowest priority number first. Titles joined with ", ".
 * Example: [A(P2), B(P1, done), C(P1), D(P2)]  ->  ['P1: C', 'P2: A, D']
 * Tip: chain the steps (filter, group, sort the keys, map to strings).
 */
export function openByPriority(tasks: Task[]): string[] {
  throw new Error(`openByPriority is not implemented yet (${tasks.length} tasks)`);
}
