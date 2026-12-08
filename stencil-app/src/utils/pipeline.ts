// Functional helpers for the task board: small pure functions combined into bigger ones.
import type { Task } from './tasks';

export interface TaggedTask extends Task {
  tags: readonly string[];
}

export interface TaskSummary {
  total: number;
  done: number;
  /** Open (not done) tasks per priority, e.g. { 1: 2, 3: 1 } */
  openByPriority: Record<number, number>;
}

/** One pass with reduce. Each step returns a new accumulator instead of mutating counters. */
export function summarizeTasks(tasks: readonly Task[]): TaskSummary {
  return tasks.reduce<TaskSummary>(
    (acc, t) => ({
      total: acc.total + 1,
      done: acc.done + (t.done ? 1 : 0),
      openByPriority: t.done ? acc.openByPriority : { ...acc.openByPriority, [t.priority]: (acc.openByPriority[t.priority] ?? 0) + 1 },
    }),
    { total: 0, done: 0, openByPriority: {} },
  );
}

/** Adds a tag to one task without changing the array, the task or its tags array. */
export function addTag(tasks: readonly TaggedTask[], id: number, tag: string): TaggedTask[] {
  return tasks.map(t => (t.id === id && !t.tags.includes(tag) ? { ...t, tags: [...t.tags, tag] } : t));
}

/** Combines functions left to right: pipe(f, g, h)(x) === h(g(f(x))). */
export function pipe<T>(...fns: Array<(value: T) => T>): (value: T) => T {
  return value => fns.reduce((acc, fn) => fn(acc), value);
}

// Small curried steps: each takes its settings first and returns a function of the list.
export const onlyOpen = (tasks: readonly Task[]): Task[] => tasks.filter(t => !t.done);
export const byPriority = (tasks: readonly Task[]): Task[] => [...tasks].sort((a, b) => a.priority - b.priority || a.id - b.id);
export const paginate = (page: number, size: number) => (tasks: readonly Task[]): Task[] => tasks.slice((page - 1) * size, page * size);

/** Page `page` (from 1) of open tasks, most important first. */
export const visiblePage = (page: number, size: number) => pipe<readonly Task[]>(onlyOpen, byPriority, paginate(page, size));

export interface NewTask {
  id: string;
  title: string;
  done: false;
  createdAt: number;
}

export interface Deps {
  now: () => number;
  makeId: () => string;
}

/** The time and the random id come in as dependencies, so the function is pure and testable. */
export function createTask(title: string, deps: Deps): NewTask {
  return { id: deps.makeId(), title: title.trim(), done: false, createdAt: deps.now() };
}

/** The impure "edge": the real clock and randomness live here, in one place. */
export const realDeps: Deps = { now: () => Date.now(), makeId: () => Math.random().toString(36).slice(2, 10) };
