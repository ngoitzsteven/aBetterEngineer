// Formatting helpers for task budgets, due dates and titles.
// Numbers, dates and text all have traps; each function below avoids one.

/**
 * Total cost of a task's expenses, e.g. [0.1, 0.2] -> "$0.30".
 * Floating point cannot store 0.1 exactly, so add whole cents (integers) and format only at the end.
 */
export function formatTotal(prices: number[]): string {
  const cents = prices.reduce((sum, price) => sum + Math.round(price * 100), 0);
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

/**
 * A due date stored as "YYYY-MM-DD", shown as e.g. "Jan 31, 2026" for a user in `timeZone`.
 * A date-only string is a calendar day, not a moment. new Date('2026-01-31') is midnight UTC, which is
 * still Jan 30 in America/Los_Angeles, so format it in UTC to keep the same day everywhere.
 */
export function formatDueDate(due: string, timeZone: string): string {
  // timeZone is deliberately not used: a calendar date is the same day in every time zone.
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(due));
}

/**
 * A moment in time stored as an ISO 8601 UTC string, shown in the user's own time zone,
 * e.g. ("2026-01-31T23:30:00Z", "Asia/Tokyo") -> "Feb 1, 2026, 8:30 AM".
 */
export function formatTimestamp(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(new Date(iso));
}

/**
 * Shortens a title to at most `max` visible characters, adding "…" when it was cut.
 * string.length counts UTF-16 code units, so emoji can count as 2 to 7+. Intl.Segmenter counts what
 * a person sees as one character (a grapheme cluster).
 */
export function truncateTitle(title: string, max: number): string {
  const graphemes = Array.from(new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(title), s => s.segment);
  return graphemes.length <= max ? title : graphemes.slice(0, max).join('') + '…';
}

/** Titles sorted A to Z the way a person expects: ignoring case, with accented letters next to plain ones. */
export function sortTitles(titles: string[]): string[] {
  return [...titles].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
}
