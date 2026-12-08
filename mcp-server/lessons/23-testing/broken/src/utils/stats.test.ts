// Tests for the summary line.
import { describe, expect, it } from 'vitest';
import { groupByPriority, openByPriority, summarize } from './stats';
import type { Task } from './tasks';

const tasks: Task[] = [
  { id: 1, title: 'a', priority: 1, done: true },
  { id: 2, title: 'b', priority: 2, done: false },
  { id: 3, title: 'c', priority: 2, done: false },
];

describe('stats', () => {
  it('matches the snapshot', () => {
    expect(summarize(tasks)).toMatchSnapshot();
    expect(groupByPriority(tasks)).toMatchSnapshot();
    expect(openByPriority(tasks)).toMatchSnapshot();
  });
});
