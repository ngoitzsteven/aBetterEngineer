import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import ts from 'typescript';

const FILE = 'src/utils/parse-title.ts';
const json = v => JSON.stringify(v);

/**
 * Calls isPlainWords(input) in a worker thread and gives up after `ms`, so a catastrophically
 * backtracking pattern fails the check instead of freezing the MCP server.
 */
async function isPlainWordsWithTimeout(projectDir, input, ms) {
  const code = ts.transpileModule(await fs.readFile(path.join(projectDir, FILE), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const dir = path.join(os.tmpdir(), 'abe-checks');
  await fs.mkdir(dir, { recursive: true });
  const file = path.join(dir, `parse-title-${Date.now()}-${Math.random().toString(36).slice(2)}.mjs`);
  await fs.writeFile(file, code);
  const worker = new Worker(
    `const { parentPort, workerData } = require('node:worker_threads');
     import(workerData.url).then(m => parentPort.postMessage({ value: m.isPlainWords(workerData.input) }), e => parentPort.postMessage({ error: e.message }));`,
    { eval: true, workerData: { url: pathToFileURL(file).href, input } },
  );
  try {
    return await new Promise(resolve => {
      const timer = setTimeout(() => resolve({ timedOut: true }), ms);
      worker.once('message', msg => { clearTimeout(timer); resolve(msg); });
      worker.once('error', err => { clearTimeout(timer); resolve({ error: err.message }); });
    });
  } finally {
    await worker.terminate();
    await fs.rm(file, { force: true });
  }
}

export default {
  id: 'regex',
  title: 'Regular expressions and text processing',
  summary: 'Parse tags and due dates out of task titles, anchor a validator, make a greedy match lazy and remove catastrophic backtracking.',
  example: 'src/examples/14-regex/log-parser.ts',
  concept: `
A regular expression is a small pattern language for finding and extracting text.

  - Character classes: \\d digit, \\w word character, \\s whitespace, [a-z] a range, . any character.
  - Quantifiers: * zero or more, + one or more, ? optional, {4} exactly four.
  - Anchors: ^ start and $ end. Without them, a pattern matches ANYWHERE inside the text.
  - Groups: ( ) captures part of a match; (?<name> ) gives it a name; (?: ) groups without capturing.
  - Flags: g finds every match (use with matchAll or replace), i ignores case, u for Unicode.
  - Greedy vs lazy: .+ takes as much as it can, .+? as little as it can.
  - Catastrophic backtracking: nested quantifiers like (\\w+\\s?)* can try exponentially many ways to
    match before failing. One long input can freeze a server (ReDoS).
`,
  task: `
src/utils/parse-title.ts powers quick-add syntax: "Write docs #work @due(2026-01-31)". Fix four functions:

1. parseTitle finds only the first tag, never the due date, and leaves both in the text. Return every tag,
   the due date (or null), and the text without them (single spaces, trimmed).
2. isValidDate("x2026-01-31y") returns true. Only a whole "YYYY-MM-DD" string is valid.
3. findLinks("See [[Setup]] and [[Deploy]]") returns one link "Setup]] and [[Deploy". Return each link.
4. isPlainWords hangs on a long input like "aaaa...a!". Rewrite the pattern so it cannot backtrack
   exponentially, keeping the same meaning: words separated by single spaces, optional trailing space.
`,
  hints: [
    'Open src/examples/14-regex/log-parser.ts. It parses log lines with named groups and matchAll, and shows anchors, lazy matching and a safe rewrite of a nested quantifier.',
    '1: Array.from(title.matchAll(/#([\\w-]+)/g), m => m[1]) for tags, /@due\\((?<date>\\d{4}-\\d{2}-\\d{2})\\)/ for the date, then replace both with "" and collapse spaces. 2: add ^ and $. 3: .+? instead of .+. 4: avoid a group where the separator is optional inside a repeat: make every repetition end with a space.',
    '4: /^(?:\\w+\\s)*\\w*$/ matches the same strings: any number of "word + one space", then an optional last word. Every character has only one way to be matched, so it runs in linear time.',
  ],
  checks: [
    {
      name: 'parseTitle extracts every tag and the due date',
      run: async ({ importTs }) => {
        const { parseTitle } = await importTs(FILE);
        const cases = [
          ['Write docs #work #urgent @due(2026-01-31)', { text: 'Write docs', tags: ['work', 'urgent'], due: '2026-01-31' }],
          ['#home Buy milk @due(2026-02-01) now', { text: 'Buy milk now', tags: ['home'], due: '2026-02-01' }],
          ['No markers here', { text: 'No markers here', tags: [], due: null }],
        ];
        for (const [title, expected] of cases) {
          const got = parseTitle(title);
          const shaped = got && { text: got.text, tags: got.tags, due: got.due };
          if (json(shaped) !== json(expected)) return `parseTitle(${json(title)}) should be ${json(expected)}, got ${json(got)}.`;
        }
        return true;
      },
    },
    {
      name: 'isValidDate only accepts a whole YYYY-MM-DD string',
      run: async ({ importTs }) => {
        const { isValidDate } = await importTs(FILE);
        const cases = { '2026-01-31': true, 'x2026-01-31y': false, '2026-01-31 ': false, '2026-1-31': false, '12026-01-31': false };
        for (const [value, expected] of Object.entries(cases)) {
          if (isValidDate(value) !== expected) return `isValidDate(${json(value)}) should be ${expected}.`;
        }
        return true;
      },
    },
    {
      name: 'findLinks returns each [[link]] separately',
      run: async ({ importTs }) => {
        const { findLinks } = await importTs(FILE);
        const got = findLinks('See [[Setup]] and [[Deploy]]');
        if (json(got) !== json(['Setup', 'Deploy'])) return `Expected ["Setup","Deploy"], got ${json(got)}. The match is too greedy.`;
        const none = findLinks('No links');
        return json(none) === '[]' || `Expected [] when there are no links, got ${json(none)}.`;
      },
    },
    {
      name: 'isPlainWords is correct and fast on long input',
      run: async ({ importTs, projectDir }) => {
        const { isPlainWords } = await importTs(FILE);
        const cases = { 'fix the bug': true, '': true, 'fix the ': true, 'fix  the': false, 'fix!': false, ' fix': false };
        for (const [value, expected] of Object.entries(cases)) {
          if (isPlainWords(value) !== expected) return `isPlainWords(${json(value)}) should be ${expected}.`;
        }
        const out = await isPlainWordsWithTimeout(projectDir, 'a'.repeat(40) + '!', 2000);
        if (out.timedOut) return 'isPlainWords("aaaa...a!") with 40 letters did not finish within 2 seconds: catastrophic backtracking.';
        if (out.error) return `isPlainWords threw: ${out.error}`;
        return out.value === false || 'isPlainWords("aaaa...a!") should be false.';
      },
    },
  ],
  takeaway: `
Regex is everywhere: form validation, search and replace in your editor, log parsing, routing, and linters.
Anchor validators, prefer specific classes and lazy quantifiers over a greedy .*, name your groups, and
watch for nested quantifiers on user input. For structured formats like HTML, JSON, URLs or email
addresses, use a real parser (DOMParser, JSON.parse, new URL) instead.
`,
};
