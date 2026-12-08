// Labels for due dates on the board. It reads the current time itself, so tests must control the clock.

const pad = (n: number) => String(n).padStart(2, '0');

/** Today's date in the user's local time zone, as "YYYY-MM-DD". */
export function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** "overdue", "due today" or "upcoming" for a due date "YYYY-MM-DD", compared with today's local date. */
export function dueLabel(due: string): 'overdue' | 'due today' | 'upcoming' {
  const today = localToday();
  if (due < today) return 'overdue';
  if (due === today) return 'due today';
  return 'upcoming';
}
