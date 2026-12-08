// Example for lesson 14: Regular expressions
// Parsing server log lines like: "2026-01-31T09:30:00Z ERROR [db] Query took 5300ms user=42"

export interface LogEntry {
  time: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  source: string;
  message: string;
}

// ANCHORS + NAMED GROUPS
// ^ and $ make the pattern describe the WHOLE line, not just some part of it.
// (?<name>...) captures a part and lets us read it by name instead of by position.
const LINE = /^(?<time>\S+) (?<level>INFO|WARN|ERROR) \[(?<source>[\w-]+)\] (?<message>.*)$/;
//            \S+ = one or more non-space    | = or      \[ \] = literal brackets  .* = the rest

export function parseLine(line: string): LogEntry | null {
  const m = LINE.exec(line);
  if (!m?.groups) return null; // no match: not a log line
  const { time, level, source, message } = m.groups;
  return { time, level: level as LogEntry['level'], source, message };
}
// parseLine('2026-01-31T09:30:00Z ERROR [db] Query took 5300ms user=42')
//   -> { time: '2026-01-31T09:30:00Z', level: 'ERROR', source: 'db', message: 'Query took 5300ms user=42' }

// THE g FLAG + matchAll: every key=value pair in a message.
export function fields(message: string): Record<string, string> {
  return Object.fromEntries(Array.from(message.matchAll(/(\w+)=(\S+)/g), m => [m[1], m[2]]));
}
// fields('user=42 plan=pro') -> { user: '42', plan: 'pro' }

// NUMBERS FROM TEXT: \d+ for digits, then convert. Regex only ever gives you strings.
export function durationMs(message: string): number | null {
  const m = /(\d+)ms\b/.exec(message); // \b = word boundary, so "5300msx" does not match
  return m ? Number(m[1]) : null;
}

// REPLACE WITH A CALLBACK: hide email addresses before logs leave the server.
export const redactEmails = (text: string): string =>
  text.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, match => `${match[0]}***`);
// redactEmails('from ana@example.com') -> 'from a***'

// GREEDY VS LAZY
// Quoted values in: say "hi" and "bye"
export const quotedGreedy = (s: string) => s.match(/"(.*)"/)?.[1]; // hi" and "bye   (.* runs to the LAST quote)
export const quotedLazy = (s: string) => Array.from(s.matchAll(/"(.*?)"/g), m => m[1]); // ['hi', 'bye']
// Even better here: a negated class says exactly what is allowed: /"([^"]*)"/g

// CATASTROPHIC BACKTRACKING
// /^(\w+\s?)*$/ asks "words with optional spaces, repeated". On "aaaa...a!" the engine tries every way
// to split the a's between the inner + and the outer *, which doubles with each extra letter.
// Rewrite so there is only ONE way to match: each repetition must end with a space.
export const isWordList = (s: string): boolean => /^(?:\w+\s)*\w*$/.test(s);

// WHEN NOT TO USE REGEX: use a real parser for structured formats.
export const hostOf = (url: string): string => new URL(url).hostname; // not a URL regex
