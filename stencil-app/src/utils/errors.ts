// Error handling for loading and saving tasks: fail loudly with useful messages, and validate at the boundary.
import type { Task } from './tasks';

/** An HTTP failure, with the status code and (optionally) the error that caused it. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'ApiError';
  }
}

/**
 * Fetches JSON. Throws ApiError with the HTTP status when the response is not ok, and ApiError with
 * status 0 and the original error as `cause` when the network request itself fails.
 */
export async function fetchJson(url: string, fetchImpl: typeof fetch = fetch): Promise<unknown> {
  let res: Response;
  try {
    res = await fetchImpl(url);
  } catch (err) {
    throw new ApiError(`Network error while requesting ${url}`, 0, { cause: err });
  }
  if (!res.ok) throw new ApiError(`Request to ${url} failed with status ${res.status}`, res.status);
  return res.json();
}

export interface TaskSaver {
  save(tasks: Task[]): void;
}

/** Saves tasks. A failure must reach the caller (so the UI can show it), with context and the original cause. */
export function saveAll(storage: TaskSaver, tasks: Task[]): void {
  try {
    storage.save(tasks);
  } catch (err) {
    throw new Error(`Could not save ${tasks.length} tasks`, { cause: err });
  }
}

/** A result is either a value or an error. The caller must check `ok` before using either. */
export type Result<T, E = string> = { ok: true; value: T } | { ok: false; error: E };

const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
const fail = <E>(error: E): Result<never, E> => ({ ok: false, error });

/** "P1", "p2" or "3" -> 1 | 2 | 3. Bad input is an expected case, so it returns an error instead of throwing. */
export function parsePriority(text: string): Result<1 | 2 | 3> {
  const match = /^p?([123])$/i.exec(text.trim());
  return match ? ok(Number(match[1]) as 1 | 2 | 3) : fail(`Unknown priority "${text}". Use P1, P2 or P3.`);
}

/**
 * The boundary: the contents of tasks.json come from outside the program, so check them once here.
 * Errors say exactly what is wrong, so a person can fix the file.
 */
export function loadTasksFile(text: string): Result<Task[]> {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (err) {
    return fail(`tasks.json is not valid JSON: ${(err as Error).message}`);
  }
  if (!Array.isArray(data)) return fail('tasks.json must contain an array of tasks.');
  for (const [i, item] of data.entries()) {
    const t = item as Partial<Task> | null;
    const valid = typeof t === 'object' && t !== null && typeof t.id === 'number' && typeof t.title === 'string' && typeof t.done === 'boolean' && typeof t.priority === 'number';
    if (!valid) return fail(`Task at index ${i} is invalid: ${JSON.stringify(item)}`);
  }
  return ok(data as Task[]);
}
