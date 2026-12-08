// Unit tests for the board's pure task functions.
// Each test: Arrange (build input), Act (call the function), Assert (check the output AND that input is unchanged).
import { describe, expect, it } from 'vitest';
import { countRemaining, createTask, filterTasks, sortTasks, toggleTask, type Task } from './tasks';

const task = (id: number, title: string, priority = 2, done = false): Task => ({ id, title, priority, done });

describe('filterTasks', () => {
  const tasks = [task(1, 'a'), task(2, 'b', 2, true), task(3, 'c')];

  it('keeps only open tasks for "active"', () => {
    expect(filterTasks(tasks, 'active').map(t => t.id)).toEqual([1, 3]);
  });

  it('keeps only finished tasks for "done"', () => {
    expect(filterTasks(tasks, 'done').map(t => t.id)).toEqual([2]);
  });

  it('keeps everything for "all"', () => {
    expect(filterTasks(tasks, 'all')).toHaveLength(3);
  });
});

describe('countRemaining', () => {
  it('counts tasks that are not done', () => {
    expect(countRemaining([task(1, 'a'), task(2, 'b', 2, true)])).toBe(1);
  });

  it('is 0 for an empty list', () => {
    expect(countRemaining([])).toBe(0);
  });
});

describe('sortTasks', () => {
  it('puts priority 1 first, then sorts ties by title', () => {
    const sorted = sortTasks([task(1, 'b', 2), task(2, 'z', 1), task(3, 'a', 2)]);
    expect(sorted.map(t => t.id)).toEqual([2, 3, 1]);
  });

  it('does not change the input array', () => {
    const input = [task(1, 'b', 2), task(2, 'a', 1)];
    sortTasks(input);
    expect(input.map(t => t.id)).toEqual([1, 2]);
  });
});

describe('toggleTask', () => {
  it('flips done for the matching task only, without mutating', () => {
    const input = [task(1, 'a'), task(2, 'b')];
    const out = toggleTask(input, 2);
    expect(out.map(t => t.done)).toEqual([false, true]);
    expect(input[1].done).toBe(false);
    expect(out[0]).toBe(input[0]); // unchanged tasks are reused
  });
});

describe('createTask', () => {
  it('trims the title and uses the next id after the highest', () => {
    const created = createTask([task(3, 'a'), task(7, 'b')], '  New task  ');
    expect(created).toEqual({ id: 8, title: 'New task', done: false, priority: 2 });
  });

  it('starts at id 1 for an empty list', () => {
    expect(createTask([], 'First').id).toBe(1);
  });
});
