import type { Task } from '../utils/tasks';

/**
 * Loads tasks from a JSON endpoint.
 * Throws an Error when the server answers with a non-2xx status.
 */
export async function loadTasks(url = '/assets/tasks.json'): Promise<Task[]> {
  // TODO (lesson 8): fetch the tasks from `url` instead of returning nothing.
  console.warn(`loadTasks(${url}) is not implemented yet`);
  return [];
}
