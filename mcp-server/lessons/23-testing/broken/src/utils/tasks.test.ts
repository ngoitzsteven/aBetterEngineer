// Unit tests for the board's pure task functions.
import { describe, expect, it } from 'vitest';
import { sortTasks } from './tasks';

describe('tasks', () => {
  it('works', () => {
    expect(sortTasks([])).toBeTruthy();
  });
});
