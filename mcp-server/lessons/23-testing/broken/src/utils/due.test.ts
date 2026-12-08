// Tests for due date labels.
import { describe, expect, it } from 'vitest';
import { dueLabel } from './due';

describe('dueLabel', () => {
  it('says "due today" for today', () => {
    const today = new Date().toISOString().slice(0, 10);
    expect(dueLabel(today)).toBe('due today');
  });

  it('says "upcoming" for a future date', () => {
    expect(dueLabel('2026-12-31')).toBe('upcoming');
  });
});
