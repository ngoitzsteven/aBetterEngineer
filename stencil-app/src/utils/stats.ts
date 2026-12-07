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

export function summarize(tasks: Task[]): Summary {
  const done = tasks.filter(t => t.done).length;
  const total = tasks.length;
  return {
    total,
    done,
    remaining: total - done,
    percentDone: total === 0 ? 0 : Math.round((done / total) * 100),
  };
}

/** Groups tasks by priority: { 1: [...], 2: [...] }. Only priorities that have tasks appear. */
export function groupByPriority(tasks: Task[]): Record<number, Task[]> {
  return tasks.reduce<Record<number, Task[]>>((groups, task) => {
    const existing = groups[task.priority] ?? [];
    return { ...groups, [task.priority]: [...existing, task] };
  }, {});
}

/** Open (not done) task titles per priority, highest priority first, e.g. "P1: Run the dev server". */
export function openByPriority(tasks: Task[]): string[] {
  const groups = groupByPriority(tasks.filter(t => !t.done));
  return Object.keys(groups)
    .map(Number)
    .sort((a, b) => a - b)
    .map(p => `P${p}: ${groups[p].map(t => t.title).join(', ')}`);
}
