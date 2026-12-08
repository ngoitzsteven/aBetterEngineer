// Quick-add syntax for the task board: type "Write docs #work @due(2026-01-31)" and the board
// pulls out the tags and due date. Regular expressions do the text processing.

export interface ParsedTitle {
  text: string;
  tags: string[];
  /** "YYYY-MM-DD", or null when there is no @due(...) */
  due: string | null;
}

/**
 * "Write docs #work #urgent @due(2026-01-31)" -> { text: "Write docs", tags: ["work", "urgent"], due: "2026-01-31" }
 * The g flag with matchAll finds EVERY tag. A named group (?<date>...) makes the due date easy to read.
 */
export function parseTitle(title: string): ParsedTitle {
  const tags = Array.from(title.matchAll(/#([\w-]+)/g), m => m[1]);
  const due = /@due\((?<date>\d{4}-\d{2}-\d{2})\)/.exec(title)?.groups?.date ?? null;
  const text = title
    .replace(/#[\w-]+|@due\([^)]*\)/g, '') // remove tags and the due marker
    .replace(/\s+/g, ' ')                    // collapse the spaces they leave behind
    .trim();
  return { text, tags, due };
}

/** True only when the WHOLE string is a date like "2026-01-31". ^ and $ anchor the pattern to both ends. */
export function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/**
 * Wiki-style links: "See [[Setup]] and [[Deploy]]" -> ["Setup", "Deploy"].
 * .+? is lazy: it stops at the FIRST "]]" instead of running on to the last one.
 */
export function findLinks(title: string): string[] {
  return Array.from(title.matchAll(/\[\[(.+?)\]\]/g), m => m[1]);
}

/**
 * True when text is words separated by single spaces (a trailing space is fine), e.g. for a search box.
 * Each repetition must END with a space, so there is only one way to match any input and no backtracking
 * explosion. The nested pattern /^(\w+\s?)*$/ means the same thing but can take hours on a long input.
 */
export function isPlainWords(text: string): boolean {
  return /^(?:\w+\s)*\w*$/.test(text);
}
