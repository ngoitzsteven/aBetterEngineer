// Where the board keeps its tasks. A small object-oriented design:
// an interface for storage, two implementations, and a repository that only depends on the interface.
import type { Task } from './tasks';

/** Anything that can load and save tasks. The repository does not care which one it gets. */
export interface TaskStorage {
  load(): Task[];
  save(tasks: Task[]): void;
}

/** Keeps tasks in memory. Handy for tests. */
export class MemoryStorage implements TaskStorage {
  #data: Task[] = [];

  load(): Task[] {
    return structuredClone(this.#data);
  }

  /** Contract: stores a copy and never changes the array it is given. */
  save(tasks: Task[]): void {
    this.#data = structuredClone(tasks);
  }
}

/** Keeps tasks in the browser's localStorage (or anything with getItem and setItem). */
export class LocalStorageStorage implements TaskStorage {
  constructor(
    private readonly key = 'tasks',
    private readonly store: Pick<Storage, 'getItem' | 'setItem'> = localStorage,
  ) {}

  load(): Task[] {
    return JSON.parse(this.store.getItem(this.key) ?? '[]');
  }

  save(tasks: Task[]): void {
    this.store.setItem(this.key, JSON.stringify(tasks));
  }
}

/**
 * Memory storage that keeps tasks sorted by priority. It must keep the parent's contract:
 * save() must not change the caller's array, so it sorts a copy.
 */
export class SortedMemoryStorage extends MemoryStorage {
  save(tasks: Task[]): void {
    super.save([...tasks].sort((a, b) => a.priority - b.priority));
  }
}

/**
 * The only way the rest of the app changes tasks. The array is a true private field (#tasks),
 * so callers cannot reach it, and all() hands out a copy.
 */
export class TaskRepository {
  #tasks: Task[];

  constructor(private readonly storage: TaskStorage) {
    this.#tasks = storage.load();
  }

  all(): readonly Task[] {
    return [...this.#tasks];
  }

  add(title: string): Task {
    const id = this.#tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
    const task: Task = { id, title: title.trim(), done: false, priority: 2 };
    this.#tasks = [...this.#tasks, task];
    this.storage.save(this.#tasks);
    return task;
  }

  toggle(id: number): void {
    this.#tasks = this.#tasks.map(t => (t.id === id ? { ...t, done: !t.done } : t));
    this.storage.save(this.#tasks);
  }
}
