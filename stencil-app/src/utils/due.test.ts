// dueLabel reads the clock. A test that uses the REAL clock passes today and fails on another day
// (or near midnight, or in another time zone). Fake timers pin "now" to a known moment.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dueLabel } from './due';

describe('dueLabel', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 31, 23, 30)); // Jan 31 2026, 11:30 PM LOCAL time
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('says "due today" for today, even late in the evening', () => {
    expect(dueLabel('2026-01-31')).toBe('due today');
  });

  it('says "overdue" for yesterday', () => {
    expect(dueLabel('2026-01-30')).toBe('overdue');
  });

  it('says "upcoming" for tomorrow', () => {
    expect(dueLabel('2026-02-01')).toBe('upcoming');
  });
});
