import fs from 'node:fs/promises';
import path from 'node:path';

const LAB = 'labs/review';
const labDir = projectDir => path.join(projectDir, LAB);

// ---------- the pull request under review ----------

const SEARCH_JS = `// Task search: filter, highlight, paginate and fetch results.

export function searchTasks(tasks, query) {
  const q = query.trim().toLowerCase();
  if (!q) return tasks;
  return tasks.filter(t => t.title.includes(q));
}

export function highlight(title, query) {
  return title.replace(query, \`<mark>\${query}</mark>\`);
}

/** page starts at 1, like the page numbers shown in the UI. */
export function paginate(results, page, size = 10) {
  return results.slice(page * size, page * size + size);
}

const cache = {};

export async function fetchResults(query) {
  if (cache[query]) return cache[query];
  const res = await fetch('/api/search?q=' + query);
  const data = await res.json();
  cache[query] = data;
  return data;
}
`;

const RENDER_JS = `// Renders search results into the page.
import { highlight, paginate, searchTasks } from './search.js';

export function renderResults(listEl, tasks, query, page) {
  const results = paginate(searchTasks(tasks, query), page);
  listEl.innerHTML = '';
  for (const task of results) {
    const li = document.createElement('li');
    li.innerHTML = highlight(task.title, query);
    listEl.appendChild(li);
  }
}
`;

const PR_MD = `# PR #128: Add task search

Adds a search box to the task board. Typing filters tasks by title, highlights the match,
and shows 10 results per page. Results from the server are cached.

Files: src/search.js (new), src/render.js (new). No tests yet, will add later.
`;

/** The planted problems, found by a unique piece of their line. Reviewers must mark them as blockers. */
const BUGS = [
  { file: 'src/search.js', marker: 't.title.includes(q)', what: 'case-sensitive match: the title is not lower-cased' },
  { file: 'src/search.js', marker: 'title.replace(query,', what: 'only the first match is replaced, and the case of the title is ignored' },
  { file: 'src/search.js', marker: 'results.slice(page * size', what: 'page starts at 1, so page 1 skips the first 10 results' },
  { file: 'src/search.js', marker: "'/api/search?q=' + query", what: 'the query is not URL-encoded (encodeURIComponent)' },
  { file: 'src/render.js', marker: 'li.innerHTML = highlight', what: 'task titles go into innerHTML: a title with <img onerror=...> runs script (XSS)' },
];

const lineOf = (text, marker) => text.split('\n').findIndex(l => l.includes(marker)) + 1;

// ---------- exercise 2: vague comments ----------

const VAGUE = `# Vague review comments

Rewrite each comment so the author knows what is wrong, why it matters, and what to do.
Put your versions in better-comments.md, numbered 1 to 4.

1. On \`const d = tasks.filter(t => t.due < now);\`
   > Bad naming.

2. On \`setTimeout(save, 0);\`
   > Why?

3. On \`catch (e) { }\`
   > This is wrong.

4. On \`for (let i = 0; i < tasks.length; i++) { total = total + tasks[i].estimate; }\`
   > Fix this.
`;

/** For each vague comment: the identifiers a specific rewrite would mention. */
const VAGUE_KEYS = [/\bd\b|name|overdue/i, /setTimeout|\b0\b|delay|tick|event loop/i, /catch|swallow|error|empty/i, /reduce|loop|total|estimate/i];

// ---------- exercise 3: an oversized change ----------

const BIG = `# One huge pull request: "Misc improvements" (2,140 lines)

The author asks you to approve it. It contains these changes:

A. Rename \`Task.title\` to \`Task.name\` in tasks.ts
B. Fix: the "remaining" counter counted finished tasks
C. New feature: due date reminders (reminders.ts)
D. Run Prettier on every file (whitespace and quotes only)
E. Rename \`Task.title\` to \`Task.name\` in task-item.tsx and task-board.tsx
F. Tests for due date reminders (reminders.test.ts)
G. Rename \`Task.title\` to \`Task.name\` in the API and its tests
H. Upgrade @stencil/core from 4.20 to 4.45

Split it into smaller pull requests that are each easy to review, and that do ONE kind of thing.
Write split.md with one line per pull request, like:  PR 1: A, B
`;

const GROUPS = { A: 'rename', E: 'rename', G: 'rename', B: 'fix', C: 'feature', F: 'feature', D: 'format', H: 'deps' };

// ---------- exercise 4: a PR description ----------

const SMALL_DIFF = `diff --git a/src/utils/tasks.ts b/src/utils/tasks.ts
@@ export function createTask(tasks: Task[], title: string): Task {
-  return { id: nextId, title: title.trim(), done: false, priority: 2 };
+  const clean = title.trim();
+  if (clean.length === 0) throw new Error('A task needs a title');
+  if (clean.length > 120) throw new Error('Titles can be at most 120 characters');
+  return { id: nextId, title: clean, done: false, priority: 2 };

diff --git a/src/utils/tasks.test.ts b/src/utils/tasks.test.ts
+  it('rejects empty and overlong titles', () => {
+    expect(() => createTask([], '   ')).toThrow('needs a title');
+    expect(() => createTask([], 'x'.repeat(121))).toThrow('120');
+  });

Context: issue #87 reported that pasting a whole email into the title field froze the board.
`;

const README = `# Code review lab

You are reviewing teammates' work. Nothing here runs; read the files and write your reviews as Markdown.

1. PR.md, src/search.js and src/render.js: review the pull request in review.md.
2. vague-comments.md: rewrite the comments in better-comments.md.
3. big-change.md: plan the split in split.md.
4. small.diff: write its pull request description in pr-description.md.
`;

async function setup(projectDir) {
  const dir = labDir(projectDir);
  await fs.rm(dir, { recursive: true, force: true });
  const files = {
    'README.md': README,
    'PR.md': PR_MD,
    'src/search.js': SEARCH_JS,
    'src/render.js': RENDER_JS,
    'vague-comments.md': VAGUE,
    'big-change.md': BIG,
    'small.diff': SMALL_DIFF,
  };
  for (const [rel, content] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(dir, rel)), { recursive: true });
    await fs.writeFile(path.join(dir, rel), content);
  }
}

const read = async (projectDir, rel) => fs.readFile(path.join(labDir(projectDir), rel), 'utf8').catch(() => null);

/** Parses review.md lines like "- [blocker] src/search.js:6 the title is not lower-cased". */
function parseReview(text) {
  const re = /\[(blocker|suggestion|nit|question)\]\s*`?((?:src\/)?[\w.-]+\.js):(\d+)`?\s*[-:]?\s*(.*)/i;
  return text
    .split('\n')
    .map(l => re.exec(l))
    .filter(Boolean)
    .map(m => ({ label: m[1].toLowerCase(), file: m[2].startsWith('src/') ? m[2] : `src/${m[2]}`, line: Number(m[3]), comment: m[4].trim() }));
}

const SOLUTION_REVIEW = `# Review of PR #128

- [blocker] src/search.js:6 Lower-case the title too (t.title.toLowerCase().includes(q)), otherwise "Buy" never matches the query "buy".
- [blocker] src/search.js:10 replace() with a string only highlights the first match and is case-sensitive; use a regex with the gi flags and escape the query.
- [blocker] src/search.js:15 The UI pages start at 1, so page 1 skips the first 10 results. Use (page - 1) * size.
- [blocker] src/search.js:22 Encode the query with encodeURIComponent, otherwise "a&b" or "#" breaks the URL.
- [blocker] src/render.js:9 innerHTML with a task title allows XSS: a title like <img src=x onerror=alert(1)> runs. Build the <mark> with DOM nodes and textContent.
- [suggestion] src/search.js:18 The cache never expires, so edited tasks keep showing stale results. Could we add a max age?
- [question] src/search.js:21 What should happen when the request fails? res.ok is not checked.
- [nit] PR.md: please add tests in this PR rather than later.
`;

async function solve(projectDir) {
  const dir = labDir(projectDir);
  const files = {
    'review.md': SOLUTION_REVIEW,
    'better-comments.md': `1. \`d\` does not say what it holds, and I had to read the filter to find out. Could you rename it to \`overdueTasks\`, so the next line reads like a sentence?
2. Why is save() delayed with setTimeout(save, 0)? If it is to wait for the current event loop tick to finish rendering, please add a comment, because otherwise someone will remove it as dead code.
3. This empty catch swallows the error, so a failed save looks like a success to the user. Could we show a message and log e, or let it reach the caller instead?
4. This loop works, but a reduce would say "sum the estimates" directly: const total = tasks.reduce((sum, t) => sum + t.estimate, 0). It also avoids the mutable total, which is easy to forget to reset.
`,
    'split.md': 'PR 1: H\nPR 2: D\nPR 3: A, E, G\nPR 4: B\nPR 5: C, F\n',
    'pr-description.md': `## Summary
createTask now rejects empty titles and titles longer than 120 characters, with a clear error message for each.

## Why
Pasting a whole email into the title field froze the board (closes #87). Empty titles were also accepted.

## How to test
- npm test: the new test covers both cases.
- In the app, paste 200 characters into the title field and submit: you should see the error instead of a frozen board.

## Notes
The board shows the error message from createTask, so no UI change was needed.
`,
  };
  for (const [rel, content] of Object.entries(files)) await fs.writeFile(path.join(dir, rel), content);
}

const words = text => text.trim().split(/\s+/).filter(Boolean).length;

export default {
  id: 'code-review',
  title: 'Code review: giving and receiving',
  summary: 'Review a pull request with planted bugs, rewrite vague comments into actionable ones, split an oversized change, and write a PR description.',
  example: 'src/examples/24-code-review/review-guide.md',
  sandbox: LAB,
  concept: `
Code review is a teammate reading your change before it is merged. It catches bugs, spreads knowledge, and
keeps the code base consistent. Reviewing well is a skill you can practise.

  - What to look for, in order: does it work (correctness, edge cases), is it safe (security, data loss),
    is it tested, is it clear (names, structure), does it fit the code base. Formatting is for tools.
  - Good comments are kind, specific and actionable: point at the line, say what is wrong, why it matters,
    and suggest a fix or ask a real question. Review the code, not the person.
  - Label severity: blocker (must fix before merge), suggestion (worth doing), nit (tiny, optional),
    question (you want to understand).
  - Small pull requests that do one thing get faster, better reviews. Separate refactors, formatting,
    dependency upgrades, fixes and features.
  - A good PR description says what changed, why, and how to test it.
  - Receiving review: assume good intent, ask when unclear, and do not take it personally.
`,
  task: `
start_lesson created labs/review inside your project. Read its README.md, then:

1. Review PR #128 (PR.md, src/search.js, src/render.js). Write review.md with one finding per line:
     - [blocker] src/search.js:12 what is wrong, why, and what to do
   Use [blocker], [suggestion], [nit] or [question]. There are 5 planted bugs; find at least 4 and mark them
   as blockers. Every comment must be at least 8 words: say why, not just "wrong".
2. Rewrite the four comments in vague-comments.md into better-comments.md (numbered 1. to 4.). Each should name
   the code it is about, say why it matters, and suggest a change or ask a real question.
3. Split the change in big-change.md into pull requests that each do one kind of thing. Write split.md.
4. Write pr-description.md for small.diff with the sections Summary, Why and How to test.
`,
  hints: [
    'Open src/examples/24-code-review/review-guide.md. It has a review checklist, before-and-after comments, and a PR description template.',
    'For the PR: test each function in your head with real input. Does "Buy milk" match the query "buy"? What does page 1 show? What happens to a query like "a&b"? What if a task title contains HTML? For the split, group by kind: renames together, a fix alone, a feature with its tests, formatting alone, the upgrade alone.',
    'The five bugs are on these lines: searchTasks (title not lower-cased), highlight (string replace: first match only, case-sensitive), paginate (page starts at 1), fetchResults (query not encoded), and render.js innerHTML (XSS).',
  ],
  checks: [
    {
      name: 'review.md finds the planted bugs and marks them as blockers',
      run: async ({ projectDir }) => {
        const text = await read(projectDir, 'review.md');
        if (text === null) return 'Write your review in labs/review/review.md.';
        const findings = parseReview(text);
        if (findings.length === 0) return 'No findings found. Use one line per finding, like: - [blocker] src/search.js:6 why and what to do';
        const short = findings.find(f => words(f.comment) < 8);
        if (short) return `The comment on ${short.file}:${short.line} is too short to act on. Say what is wrong, why, and what to do.`;
        const sources = { 'src/search.js': SEARCH_JS, 'src/render.js': RENDER_JS };
        let found = 0;
        let notBlocker = null;
        const missedFiles = [];
        for (const bug of BUGS) {
          const line = lineOf(sources[bug.file], bug.marker);
          const near = findings.filter(f => f.file === bug.file && Math.abs(f.line - line) <= 1);
          const hit = near.find(f => f.label === 'blocker') ?? near[0];
          if (!hit) missedFiles.push(bug.file);
          else {
            found++;
            if (hit.label !== 'blocker') notBlocker ??= `${bug.file}:${line}`;
          }
        }
        if (found < 4) {
          const where = Object.entries(missedFiles.reduce((acc, f) => ({ ...acc, [f]: (acc[f] ?? 0) + 1 }), {})).map(([f, n]) => `${n} in ${f}`).join(', ');
          return `You found ${found} of 5 planted bugs. Still hidden: ${where}. Check the line numbers in your findings, too.`;
        }
        return !notBlocker || `The finding on ${notBlocker} is a real bug: label it [blocker], not a nit or suggestion.`;
      },
    },
    {
      name: 'better-comments.md makes each comment specific and actionable',
      run: async ({ projectDir }) => {
        const text = await read(projectDir, 'better-comments.md');
        if (text === null) return 'Write your rewrites in labs/review/better-comments.md, numbered 1. to 4.';
        const items = text.split(/^\s*(?=[1-4][.)]\s)/m).filter(s => /^[1-4][.)]\s/.test(s.trim()));
        if (items.length < 4) return `Found ${items.length} numbered comments. Number them 1. to 4.`;
        for (const [i, item] of items.slice(0, 4).entries()) {
          if (words(item) < 15) return `Comment ${i + 1} is too short. Say what is wrong, why it matters, and what to do.`;
          if (!VAGUE_KEYS[i].test(item)) return `Comment ${i + 1} does not name the code it is about. Mention the variable, call or construct.`;
          if (!/\b(because|since|so|otherwise|which|means|makes|hides|harder|risk|looks like|unclear|confusing)\b/i.test(item)) return `Comment ${i + 1} does not say WHY it matters.`;
          if (!/\?|\b(could|consider|suggest|rename|instead|try|use|please|how about|what about|would)\b/i.test(item)) return `Comment ${i + 1} does not suggest a change or ask a real question.`;
        }
        return true;
      },
    },
    {
      name: 'split.md separates the change into focused pull requests',
      run: async ({ projectDir }) => {
        const text = await read(projectDir, 'split.md');
        if (text === null) return 'Write your plan in labs/review/split.md, one line per pull request, like: PR 1: A, B';
        const prs = text.split('\n').map(l => /^\s*[-*]?\s*PR\s*\d+\s*:\s*(.+)$/i.exec(l)).filter(Boolean).map(m => m[1].toUpperCase().match(/\b[A-H]\b/g) ?? []);
        const seen = prs.flat();
        const missing = Object.keys(GROUPS).filter(k => !seen.includes(k));
        if (missing.length) return `Every change must go somewhere. Missing: ${missing.join(', ')}.`;
        if (seen.length !== new Set(seen).size) return 'A change appears in more than one pull request.';
        for (const pr of prs) {
          const kinds = new Set(pr.map(k => GROUPS[k]));
          if (kinds.size > 1) return `PR with ${pr.join(', ')} mixes different kinds of change. Keep each pull request to one kind.`;
        }
        for (const kind of new Set(Object.values(GROUPS))) {
          const holders = prs.filter(pr => pr.some(k => GROUPS[k] === kind));
          if (holders.length > 1) return `The ${kind === 'rename' ? 'rename' : kind === 'feature' ? 'feature and its tests' : kind} is split across pull requests. Changes that only make sense together should stay together.`;
        }
        return true;
      },
    },
    {
      name: 'pr-description.md explains what, why and how to test',
      run: async ({ projectDir }) => {
        const text = await read(projectDir, 'pr-description.md');
        if (text === null) return 'Write the description in labs/review/pr-description.md.';
        for (const [name, re] of [['Summary', /^#+\s*(summary|what)/im], ['Why', /^#+\s*(why|motivation|context)/im], ['How to test', /^#+\s*(how to test|testing|test plan)/im]]) {
          if (!re.test(text)) return `Add a "${name}" section (a Markdown heading).`;
        }
        if (words(text) < 50) return 'The description is very short. A reviewer should understand the change without opening the diff.';
        if (!/120/.test(text) || !/empty|blank/i.test(text)) return 'Say what the change does: it rejects empty titles and titles over 120 characters.';
        return /#87/.test(text) || 'Link the issue it fixes (#87), so reviewers can see the original report.';
      },
    },
  ],
  setup,
  solve,
  solution: `
labs/review/review.md:

\`\`\`md
${SOLUTION_REVIEW}\`\`\`

The planted bugs:
${BUGS.map(b => `- ${b.file}:${lineOf(b.file === 'src/search.js' ? SEARCH_JS : RENDER_JS, b.marker)}: ${b.what}`).join('\n')}

split.md: one pull request per kind of change, for example
PR 1: H (dependency upgrade), PR 2: D (formatting), PR 3: A, E, G (the rename), PR 4: B (bug fix), PR 5: C, F (feature with its tests).
`,
  takeaway: `
Reviewing is reading code with a purpose: correctness, safety, tests, clarity, in that order. Specific, kind,
labelled comments get bugs fixed without friction, and small single-purpose pull requests make all of it
faster. You will review far more code than you write, so this skill compounds.
`,
};
