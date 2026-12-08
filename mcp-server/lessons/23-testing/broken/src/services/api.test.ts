// Tests for loading tasks.
import { describe, expect, it } from 'vitest';
import { loadTasks } from './api';

describe('loadTasks', () => {
  it('returns tasks', async () => {
    const tasks = await loadTasks();
    expect(tasks.length).toBeGreaterThan(0);
  });
});
