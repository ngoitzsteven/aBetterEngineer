// Where the board keeps its tasks.
import type { Task } from './tasks';

/** Keeps tasks in memory. Handy for tests. */
export class MemoryStorage {
  data: Task[] = [];

  load(): Task[] {
    return structuredClone(this.data);
  }

  /** Contract: stores a copy and never changes the array it is given. */
  save(tasks: Task[]): void {
    this.data = structuredClone(tasks);
  }
}

/** Keeps tasks in the browser's localStorage (or anything with getItem and setItem). */
export class LocalStorageStorage {
  constructor(
    private readonly key = 'tasks',
    private readonly store: Pick<Storage, 'getItem' | 'setItem'> = localStorage,
  ) {}

  read(): Task[] {
    return JSON.parse(this.store.getItem(this.key) ?? '[]');
  }

  write(tasks: Task[]): void {
    this.store.setItem(this.key, JSON.stringify(tasks));
  }
}

/** Memory storage that keeps tasks sorted by priority. */
export class SortedMemoryStorage extends MemoryStorage {
  save(tasks: Task[]): void {
    tasks.sort((a, b) => a.priority - b.priority);
    super.save(tasks);
  }
}

/** The only way the rest of the app changes tasks. */
export class TaskRepository {
  tasks: Task[];

  constructor(private readonly storage: MemoryStorage) {
    this.tasks = storage.load();
  }

  all(): Task[] {
    return this.tasks;
  }

  add(title: string): Task {
    const id = this.tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
    const task: Task = { id, title: title.trim(), done: false, priority: 2 };
    this.tasks.push(task);
    this.storage.save(this.tasks);
    return task;
  }

  toggle(id: number): void {
    this.tasks = this.tasks.map(t => (t.id === id ? { ...t, done: !t.done } : t));
    this.storage.save(this.tasks);
  }
}
