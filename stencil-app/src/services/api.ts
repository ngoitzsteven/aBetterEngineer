import type { Task } from '../utils/tasks';

/**
 * Loads tasks from a JSON endpoint.
 * Throws an Error when the server answers with a non-2xx status.
 */
export async function loadTasks(url = '/assets/tasks.json'): Promise<Task[]> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load tasks: ${response.status}`);
  }
  return response.json();
}
