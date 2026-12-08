// Behaviour tests for the summary line. Each assertion states the exact value a user should see,
// so a wrong number fails the test (a snapshot would just record whatever the code printed).
import { describe, expect, it } from 'vitest';
import { groupByPriority, openByPriority, summarize } from './stats';
import type { Task } from './tasks';

const task = (id: number, title: string, priority: number, done = false): Task => ({ id, title, priority, done });

describe('summarize', () => {
  it('counts tasks and rounds the percentage', () => {
    expect(summarize([task(1, 'a', 1, true), task(2, 'b', 1), task(3, 'c', 1)])).toEqual({ total: 3, done: 1, remaining: 2, percentDone: 33 });
  });

  it('gives 0% for no tasks instead of NaN', () => {
    expect(summarize([]).percentDone).toBe(0);
  });
});

describe('groupByPriority', () => {
  it('groups by priority, keeping order', () => {
    const groups = groupByPriority([task(1, 'a', 2), task(2, 'b', 1), task(3, 'c', 2)]);
    expect(groups[2].map(t => t.id)).toEqual([1, 3]);
    expect(groups[1].map(t => t.id)).toEqual([2]);
  });
});

describe('openByPriority', () => {
  it('lists only open tasks, lowest priority number first, sorted as numbers', () => {
    const lines = openByPriority([task(1, 'late', 10), task(2, 'soon', 2), task(3, 'finished', 2, true)]);
    expect(lines).toEqual(['P2: soon', 'P10: late']);
  });
});
