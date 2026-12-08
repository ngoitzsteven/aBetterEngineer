// Functional helpers for the task board: small pure functions combined into bigger ones.
import type { Task } from './tasks';

export interface TaggedTask extends Task {
  tags: string[];
}

export interface TaskSummary {
  total: number;
  done: number;
  /** Open (not done) tasks per priority, e.g. { 1: 2, 3: 1 } */
  openByPriority: Record<number, number>;
}

export function summarizeTasks(tasks: Task[]): TaskSummary {
  let total = 0;
  let done = 0;
  const openByPriority: Record<number, number> = {};
  for (let i = 0; i < tasks.length; i++) {
    total++;
    if (tasks[i].done) done++;
    for (let p = 1; p <= 3; p++) {
      if (tasks[i].priority === p) openByPriority[p] = (openByPriority[p] ?? 0) + 1;
    }
  }
  return { total, done, openByPriority };
}

/** Adds a tag to one task without changing the array, the task or its tags array. */
export function addTag(tasks: TaggedTask[], id: number, tag: string): TaggedTask[] {
  const task = tasks.find(t => t.id === id);
  if (task && !task.tags.includes(tag)) task.tags.push(tag);
  return [...tasks];
}

/** Combines functions left to right: pipe(f, g, h)(x) === h(g(f(x))). */
export function pipe<T>(...fns: Array<(value: T) => T>): (value: T) => T {
  throw new Error('not implemented');
}

// Small curried steps: each takes its settings first and returns a function of the list.
export const onlyOpen = (tasks: readonly Task[]): Task[] => tasks.filter(t => !t.done);
export const byPriority = (tasks: readonly Task[]): Task[] => [...tasks].sort((a, b) => a.priority - b.priority || a.id - b.id);
export const paginate = (page: number, size: number) => (tasks: readonly Task[]): Task[] => {
  throw new Error('not implemented');
};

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

export function createTask(title: string): NewTask {
  return { id: Math.random().toString(36).slice(2, 10), title: title.trim(), done: false, createdAt: Date.now() };
}

/** The impure "edge": the real clock and randomness live here, in one place. */
export const realDeps: Deps = { now: () => Date.now(), makeId: () => Math.random().toString(36).slice(2, 10) };
