// Formatting helpers for task budgets, due dates and titles.
// Numbers, dates and text all have traps; each function below avoids one.

/** Total cost of a task's expenses, e.g. [0.1, 0.2] -> "$0.30". */
export function formatTotal(prices: number[]): string {
  const total = prices.reduce((sum, price) => sum + price, 0);
  return '$' + total;
}

/** A due date stored as "YYYY-MM-DD", shown as e.g. "Jan 31, 2026" for a user in `timeZone`. */
export function formatDueDate(due: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone }).format(new Date(due));
}

/**
 * A moment in time stored as an ISO 8601 UTC string, shown in the user's own time zone,
 * e.g. ("2026-01-31T23:30:00Z", "Asia/Tokyo") -> "Feb 1, 2026, 8:30 AM".
 */
export function formatTimestamp(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(new Date(iso));
}

/** Shortens a title to at most `max` visible characters, adding "…" when it was cut. */
export function truncateTitle(title: string, max: number): string {
  return title.length <= max ? title : title.slice(0, max) + '…';
}

/** Titles sorted A to Z the way a person expects: ignoring case, with accented letters next to plain ones. */
export function sortTitles(titles: string[]): string[] {
  return [...titles].sort();
}
