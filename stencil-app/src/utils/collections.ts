// Data structures behind the task board: picking the right one makes code faster and simpler.
import type { Task } from './tasks';

/** Map from id to task: one O(n) pass to build, then every lookup is O(1) instead of scanning the array. */
export function indexById(tasks: readonly Task[]): Map<number, Task> {
  return new Map(tasks.map(t => [t.id, t]));
}

export function findTask(index: Map<number, Task>, id: number): Task | undefined {
  return index.get(id);
}

/** Trimmed, lower-case tags with duplicates removed, in first-seen order. A Set keeps only unique values. */
export function normalizeTags(tags: readonly string[]): string[] {
  return [...new Set(tags.map(t => t.trim().toLowerCase()).filter(Boolean))];
}

/**
 * Undo and redo with two stacks. Doing something new pushes the old state on the undo stack and
 * clears the redo stack; undo moves one state from undo to redo; redo moves it back.
 */
export class History<T> {
  #undo: T[] = [];
  #redo: T[] = [];

  constructor(public current: T) {}

  push(next: T): void {
    this.#undo.push(this.current);
    this.#redo = [];
    this.current = next;
  }

  undo(): boolean {
    const previous = this.#undo.pop();
    if (previous === undefined) return false;
    this.#redo.push(this.current);
    this.current = previous;
    return true;
  }

  redo(): boolean {
    const next = this.#redo.pop();
    if (next === undefined) return false;
    this.#undo.push(this.current);
    this.current = next;
    return true;
  }

  get canUndo(): boolean {
    return this.#undo.length > 0;
  }

  get canRedo(): boolean {
    return this.#redo.length > 0;
  }
}

export interface FlatItem {
  id: number;
  title: string;
  /** null for top-level items */
  parentId: number | null;
}

export interface TreeNode extends FlatItem {
  children: TreeNode[];
}

/**
 * Turns a flat list with parentId into a tree, keeping the original order.
 * Two passes with a Map: create every node, then attach each one to its parent. O(n), any order of input.
 * Items whose parent does not exist are treated as top-level.
 */
export function buildTree(items: readonly FlatItem[]): TreeNode[] {
  const nodes = new Map<number, TreeNode>(items.map(item => [item.id, { ...item, children: [] }]));
  const roots: TreeNode[] = [];
  for (const item of items) {
    const node = nodes.get(item.id)!;
    const parent = item.parentId === null ? undefined : nodes.get(item.parentId);
    (parent ? parent.children : roots).push(node);
  }
  return roots;
}
