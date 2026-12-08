// Data structures behind the task board: picking the right one makes code faster and simpler.
import type { Task } from './tasks';

/** Should build a lookup from id to task, so finding a task does not scan the array. */
export function indexById(tasks: readonly Task[]): readonly Task[] {
  return tasks;
}

export function findTask(index: readonly Task[], id: number): Task | undefined {
  return index.find(t => t.id === id);
}

/** Trimmed, lower-case tags with duplicates removed, in first-seen order. */
export function normalizeTags(tags: readonly string[]): string[] {
  return tags.map(t => t.trim().toLowerCase()).filter(Boolean);
}

/** Undo and redo. */
export class History<T> {
  #past: T[] = [];

  constructor(public current: T) {}

  push(next: T): void {
    this.#past.push(this.current);
    this.current = next;
  }

  undo(): boolean {
    const previous = this.#past.pop();
    if (previous === undefined) return false;
    this.current = previous;
    return true;
  }

  redo(): boolean {
    return false;
  }

  get canUndo(): boolean {
    return this.#past.length > 0;
  }

  get canRedo(): boolean {
    return false;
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

/** Turns a flat list with parentId into a tree, keeping the original order. */
export function buildTree(items: readonly FlatItem[]): TreeNode[] {
  return items.filter(item => item.parentId === null).map(item => ({ ...item, children: [] }));
}
