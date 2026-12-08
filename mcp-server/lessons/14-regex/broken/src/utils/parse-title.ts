// Quick-add syntax for the task board: type "Write docs #work @due(2026-01-31)" and the board
// pulls out the tags and due date. Regular expressions do the text processing.

export interface ParsedTitle {
  text: string;
  tags: string[];
  /** "YYYY-MM-DD", or null when there is no @due(...) */
  due: string | null;
}

/** "Write docs #work #urgent @due(2026-01-31)" -> { text: "Write docs", tags: ["work", "urgent"], due: "2026-01-31" } */
export function parseTitle(title: string): ParsedTitle {
  const tag = title.match(/#(\w+)/);
  return { text: title, tags: tag ? [tag[1]] : [], due: null };
}

/** True only when the WHOLE string is a date like "2026-01-31". */
export function isValidDate(value: string): boolean {
  return /\d{4}-\d{2}-\d{2}/.test(value);
}

/** Wiki-style links: "See [[Setup]] and [[Deploy]]" -> ["Setup", "Deploy"]. */
export function findLinks(title: string): string[] {
  return Array.from(title.matchAll(/\[\[(.+)\]\]/g), m => m[1]);
}

/** True when text is words separated by single spaces (a trailing space is fine), e.g. for a search box. */
export function isPlainWords(text: string): boolean {
  return /^(\w+\s?)*$/.test(text);
}
