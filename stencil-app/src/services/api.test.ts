// loadTasks calls fetch. Tests replace fetch with a fake so they are fast, never touch the network,
// and can simulate any answer, including errors.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadTasks } from './api';

const respond = (status: number, body: unknown) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('loadTasks', () => {
  it('returns the tasks the server sends', async () => {
    const fetchMock = respond(200, [{ id: 1, title: 'From the server', done: false, priority: 1 }]);
    vi.stubGlobal('fetch', fetchMock);

    const tasks = await loadTasks('/api/tasks');

    expect(tasks.map(t => t.title)).toEqual(['From the server']);
    expect(fetchMock).toHaveBeenCalledWith('/api/tasks');
  });

  it('throws when the server answers with an error status', async () => {
    vi.stubGlobal('fetch', respond(500, { error: 'boom' }));
    await expect(loadTasks()).rejects.toThrow('500');
  });
});
