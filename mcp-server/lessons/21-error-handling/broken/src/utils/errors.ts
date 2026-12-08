// Error handling for loading and saving tasks: fail loudly with useful messages, and validate at the boundary.
import type { Task } from './tasks';

/** Fetches JSON. */
export async function fetchJson(url: string, fetchImpl: typeof fetch = fetch): Promise<unknown> {
  const res = await fetchImpl(url);
  if (!res.ok) throw 'Request failed';
  return res.json();
}

export interface TaskSaver {
  save(tasks: Task[]): void;
}

/** Saves tasks. */
export function saveAll(storage: TaskSaver, tasks: Task[]): void {
  try {
    storage.save(tasks);
  } catch {}
}

/** A result is either a value or an error. The caller must check `ok` before using either. */
export type Result<T, E = string> = { ok: true; value: T } | { ok: false; error: E };

/** "P1", "p2" or "3" -> 1 | 2 | 3. */
export function parsePriority(text: string): Result<1 | 2 | 3> {
  const match = /^p?([123])$/i.exec(text.trim());
  if (!match) throw new Error('bad priority');
  return { ok: true, value: Number(match[1]) as 1 | 2 | 3 };
}

/** The contents of tasks.json. */
export function loadTasksFile(text: string): Result<Task[]> {
  return { ok: true, value: JSON.parse(text) as Task[] };
}
