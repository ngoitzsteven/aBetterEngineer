import fs from 'node:fs/promises';
import path from 'node:path';

const LAB = 'labs/docs';
const labDir = projectDir => path.join(projectDir, LAB);
const TASKS = 'src/utils/tasks.ts';

// ---------- the lab: a tiny task API whose docs need work ----------

const PACKAGE = {
  name: 'task-api',
  private: true,
  type: 'module',
  scripts: { seed: 'node seed.js', start: 'node server.js' },
};

const SEED = `// Creates data/tasks.json with sample tasks. The server needs this file.
import fs from 'node:fs';

fs.mkdirSync('data', { recursive: true });
fs.writeFileSync('data/tasks.json', JSON.stringify([{ id: 1, title: 'Read the README', done: false }], null, 2));
console.log('Wrote data/tasks.json');
`;

const SERVER = `import fs from 'node:fs';
import http from 'node:http';

const port = Number(process.env.PORT ?? 3000);
const tasks = JSON.parse(fs.readFileSync('data/tasks.json', 'utf8'));

http
  .createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(req.url === '/tasks' ? tasks : { error: 'Not found' }));
  })
  .listen(port, () => console.log(\`Task API on http://localhost:\${port}/tasks\`));
`;

const README_BROKEN = `# Task API

A tiny JSON API that serves the task board's tasks.

## Getting started

\`\`\`sh
npm install
npm start
\`\`\`

Then open http://localhost:3000/tasks.
`;

const CART = `// Shopping cart helpers.

// cart total
export function cartTotal(items) {
  let total = 0; // set total to 0
  // loop over the items
  for (const item of items) {
    total += item.price * item.qty; // add price times qty to total
  }
  return Math.round(total * 100) / 100;
}

// sort items
export function sortedByPrice(items) {
  return items.slice().sort((a, b) => a.price - b.price);
}

let timer;
// save the cart
export function scheduleSave(save) {
  clearTimeout(timer);
  timer = setTimeout(save, 300);
}
`;

/** Comments that only repeat the code. They should be removed or replaced. */
const REDUNDANT = ['// set total to 0', '// loop over the items', '// add price times qty to total', '// cart total', '// sort items', '// save the cart'];

/** Lines whose reason is not obvious. Each needs a comment that explains WHY. */
const TRICKY = [
  { marker: 'Math.round(total * 100) / 100', topic: 'rounding (floating point)' },
  { marker: 'items.slice().sort(', topic: 'copying before sort (sort mutates)' },
  { marker: 'setTimeout(save, 300)', topic: 'the 300 ms delay (debounce)' },
];

const ADR_TEMPLATE = `# NNNN: Title of the decision

## Status
Proposed | Accepted | Superseded by NNNN

## Context
What problem are we solving? What forces and constraints matter?

## Decision
What did we decide, in a sentence or two?

## Consequences
What becomes easier, and what becomes harder or riskier, because of this decision?
`;

const DECISION = `# Decision to record

The task API keeps tasks in data/tasks.json. With more users, two requests sometimes write at the same time and
one change is lost, and loading the whole file for every request is getting slow (5,000 tasks).

The team discussed it and chose SQLite (a database stored in one file, no server to run), over:
- keeping the JSON file and adding a lock,
- running PostgreSQL (a database server).

Reasons given: SQLite handles concurrent writes safely with transactions, can query one task without loading all
of them, and needs no extra service to deploy. Downsides mentioned: a migration step for existing data, the team
must learn SQL, and if the API ever runs on several servers, one SQLite file will not be enough.

Write this up as docs/adr/0001-<short-title>.md using docs/adr/template.md.
`;

const LAB_README = `# Documentation lab

1. Follow README.md from scratch, as a new teammate would. Fix it so it works.
2. Write an ADR for DECISION.md in docs/adr/.
3. Fix the comments in src/cart.js.
(Exercise 2 of the lesson, TSDoc, is in the task board: src/utils/tasks.ts.)
`;

async function setup(projectDir) {
  const dir = labDir(projectDir);
  await fs.rm(dir, { recursive: true, force: true });
  const files = {
    'LAB.md': LAB_README,
    'README.md': README_BROKEN,
    'package.json': JSON.stringify(PACKAGE, null, 2) + '\n',
    'seed.js': SEED,
    'server.js': SERVER,
    'src/cart.js': CART,
    'DECISION.md': DECISION,
    'docs/adr/template.md': ADR_TEMPLATE,
  };
  for (const [rel, content] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(dir, rel)), { recursive: true });
    await fs.writeFile(path.join(dir, rel), content);
  }
}

const README_SOLVED = `# Task API

A tiny JSON API that serves the task board's tasks.

## Requirements

- Node.js 22 or newer

## Getting started

\`\`\`sh
npm install
npm run seed     # creates data/tasks.json with sample tasks; the server will not start without it
npm start
\`\`\`

Then open http://localhost:3000/tasks.

## Configuration

| Variable | Default | What it does |
|---|---|---|
| \`PORT\` | \`3000\` | The port the server listens on, e.g. \`PORT=8080 npm start\` |
`;

const ADR_SOLVED = `# 0001: Store tasks in SQLite instead of a JSON file

## Status
Accepted

## Context
Tasks live in data/tasks.json. Two requests writing at the same time can lose a change, and every request loads
the whole file, which is slow with 5,000 tasks.

## Decision
Use SQLite. We considered keeping the JSON file with a lock, and running PostgreSQL.

## Consequences
Writes are safe (transactions) and we can query single tasks. There is no extra service to deploy.
However, we need a one-time migration of existing data, the team has to learn SQL, and if the API ever runs on
several servers we will need a database server instead.
`;

const CART_SOLVED = `// Shopping cart helpers.

export function cartTotal(items) {
  let total = 0;
  for (const item of items) {
    total += item.price * item.qty;
  }
  // Prices are decimals, so the sum can come out as 10.299999999; round to whole cents for display.
  return Math.round(total * 100) / 100;
}

export function sortedByPrice(items) {
  // sort() changes the array in place, so copy first: callers keep their original order.
  return items.slice().sort((a, b) => a.price - b.price);
}

let timer;
export function scheduleSave(save) {
  clearTimeout(timer);
  // Debounce: wait until the user stops changing the cart for 300 ms, instead of saving on every click.
  timer = setTimeout(save, 300);
}
`;

async function solve(projectDir) {
  const dir = labDir(projectDir);
  await fs.writeFile(path.join(dir, 'README.md'), README_SOLVED);
  await fs.writeFile(path.join(dir, 'docs/adr/0001-store-tasks-in-sqlite.md'), ADR_SOLVED);
  await fs.writeFile(path.join(dir, 'src/cart.js'), CART_SOLVED);
  // The TSDoc exercise is in the task board itself: restore the documented version.
  const { TEMPLATE_DIR } = await import('../../src/project.js');
  await fs.copyFile(path.join(TEMPLATE_DIR, TASKS), path.join(projectDir, TASKS));
}

const read = async (projectDir, rel) => fs.readFile(path.join(labDir(projectDir), rel), 'utf8').catch(() => null);

/** Splits a Markdown file into { heading: body } for its ## sections. */
function sections(md) {
  const out = {};
  for (const part of md.split(/^##\s+/m).slice(1)) {
    const [heading, ...rest] = part.split('\n');
    out[heading.trim().toLowerCase()] = rest.join('\n').trim();
  }
  return out;
}

export default {
  id: 'documentation',
  title: 'Writing documentation',
  summary: 'Fix a README by following it from scratch, add TSDoc to the task functions, write an architecture decision record, and replace comments that repeat the code with comments that explain why.',
  example: 'src/examples/25-documentation/docs-guide.md',
  sandbox: LAB,
  concept: `
Documentation is how code explains itself to the next person, including you in six months.

  - README: what this is, how to get it running in minutes (every step, in order), and how to configure it.
    Test it by following it from scratch.
  - Doc comments (TSDoc / JSDoc): /** ... */ above exported functions, with @param, @returns and @example.
    Editors show them on hover, and tools can turn them into API docs.
  - Code comments explain WHY: a reason, a trap, a decision. Comments that say WHAT the next line does
    ("// add 1 to i") just repeat the code and go stale.
  - Architecture decision records (ADRs): short files that record a decision, its context, the options,
    and its consequences, so nobody has to guess later why things are the way they are.
  - Write for your reader: a new teammate needs steps, a caller needs the contract, a maintainer needs the why.
`,
  task: `
start_lesson created labs/docs inside your project, and removed the doc comments from src/utils/tasks.ts.

1. README: follow labs/docs/README.md from scratch (npm install, npm start). It fails. Fix the README so the
   steps work in order, and add a Configuration section documenting the PORT environment variable
   (see server.js).
2. TSDoc: add a /** ... */ comment above each exported function in src/utils/tasks.ts (the task board) with
   a sentence on what it does, @param for every parameter, @returns, and at least one @example in the file.
3. ADR: read labs/docs/DECISION.md and write docs/adr/0001-<short-title>.md from docs/adr/template.md, with the
   sections Status, Context, Decision and Consequences. Include the options considered and at least one downside.
4. Comments: in labs/docs/src/cart.js, remove the comments that only repeat the code, and add a comment that
   explains WHY above each of the three lines whose reason is not obvious.
`,
  hints: [
    'Open src/examples/25-documentation/docs-guide.md. It has a README skeleton, a TSDoc example, a short ADR and before-and-after comments.',
    '1: the error says data/tasks.json is missing; package.json has a script that creates it. 2: /** Does X. @param tasks - ... @param id - ... @returns ... */ 3: copy the template, fill each section from DECISION.md. 4: the three lines are the rounding, the slice() before sort, and the 300 ms timeout.',
    '1: npm install, npm run seed, npm start, plus a "## Configuration" section with PORT (default 3000). 4: e.g. above setTimeout: "// Debounce: wait until the user stops changing the cart for 300 ms, instead of saving on every click."',
  ],
  checks: [
    {
      name: 'README gets a new teammate running, and documents PORT',
      run: async ({ projectDir }) => {
        const md = await read(projectDir, 'README.md');
        if (md === null) return 'labs/docs/README.md is missing. Call start_lesson again to reset the lab.';
        const seed = md.search(/npm run seed|node seed\.js/);
        const start = md.search(/npm start|npm run start|node server\.js/);
        if (seed === -1) return 'Following the README, npm start crashes. Which step is missing? (Look at the error and at package.json.)';
        if (start === -1 || seed > start) return 'List the steps in the order they must run: the seed step comes before npm start.';
        const config = Object.entries(sections(md)).find(([h]) => /config|environment|settings/.test(h));
        if (!config) return 'Add a "## Configuration" section.';
        return (/PORT/.test(config[1]) && /3000/.test(config[1])) || 'In the Configuration section, document PORT and its default (3000).';
      },
    },
    {
      name: 'Every exported function in tasks.ts has TSDoc',
      run: async ({ read: readFile }) => {
        const code = await readFile(TASKS);
        const fns = [...code.matchAll(/export function (\w+)\(([^)]*)\)/g)];
        for (const m of fns) {
          const before = code.slice(0, m.index).trimEnd();
          if (!before.endsWith('*/')) return `${m[1]} has no /** ... */ doc comment directly above it.`;
          const doc = before.slice(before.lastIndexOf('/**'));
          const params = m[2].split(',').map(p => p.trim().split(/[?:\s]/)[0]).filter(Boolean);
          const missing = params.find(p => !new RegExp(`@param\\s+${p}\\b`).test(doc));
          if (missing) return `The doc comment for ${m[1]} has no @param for "${missing}".`;
          if (!/@returns?\b/.test(doc)) return `The doc comment for ${m[1]} has no @returns.`;
          const sentence = doc.replace(/^\/\*\*|\*\/$/g, '').split('@')[0].replace(/^\s*\*\s?/gm, '').trim();
          if (sentence.split(/\s+/).length < 4) return `Start the doc comment for ${m[1]} with a sentence saying what it does.`;
        }
        return /@example\b/.test(code) || 'Add an @example to at least one function, showing a call and its result.';
      },
    },
    {
      name: 'The ADR records context, decision, options and consequences',
      run: async ({ projectDir }) => {
        const dir = path.join(labDir(projectDir), 'docs', 'adr');
        const names = (await fs.readdir(dir).catch(() => [])).filter(n => /^0001-[\w-]+\.md$/.test(n));
        if (!names.length) return 'Create docs/adr/0001-<short-title>.md (for example 0001-store-tasks-in-sqlite.md).';
        const md = await fs.readFile(path.join(dir, names[0]), 'utf8');
        const s = sections(md);
        for (const name of ['status', 'context', 'decision', 'consequences']) {
          const body = Object.entries(s).find(([h]) => h.startsWith(name))?.[1];
          if (!body) return `Fill in the "## ${name[0].toUpperCase()}${name.slice(1)}" section.`;
          if (/^(Proposed \| Accepted|What problem|What did we decide|What becomes easier)/.test(body)) return `The ${name} section still has the template text.`;
        }
        if (!/sqlite/i.test(md) || !/json/i.test(md)) return 'Say what was decided (SQLite) and what it replaces (the JSON file).';
        if (!/postgres|lock/i.test(md)) return 'Record the other options the team considered (a lock on the JSON file, PostgreSQL).';
        const consequences = Object.entries(s).find(([h]) => h.startsWith('consequences'))[1];
        return /\b(but|however|downside|harder|cost|need|must|risk|migrat|learn)/i.test(consequences) || 'Consequences should include at least one downside, not only benefits.';
      },
    },
    {
      name: 'cart.js comments explain why, not what',
      run: async ({ projectDir }) => {
        const code = await read(projectDir, 'src/cart.js');
        if (code === null) return 'labs/docs/src/cart.js is missing. Call start_lesson again to reset the lab.';
        const left = REDUNDANT.filter(c => code.includes(c));
        if (left.length) return `These comments only repeat the code. Remove them: ${left.join(', ')}`;
        const lines = code.split('\n');
        for (const t of TRICKY) {
          const i = lines.findIndex(l => l.includes(t.marker));
          if (i === -1) return `Keep the code itself unchanged (could not find "${t.marker}").`;
          const nearby = [lines[i - 2], lines[i - 1], lines[i]].filter(Boolean).join('\n');
          const comment = (nearby.match(/\/\/.*|\/\*[\s\S]*?\*\//g) ?? []).join(' ');
          if (!comment) return `Add a comment explaining why for: ${t.marker}  (hint: ${t.topic})`;
          if (comment.split(/\s+/).length < 6) return `The comment for "${t.marker}" is too short to explain why.`;
        }
        return true;
      },
    },
  ],
  setup,
  solve,
  solution: `
labs/docs/README.md:

\`\`\`md
${README_SOLVED}\`\`\`

labs/docs/docs/adr/0001-store-tasks-in-sqlite.md:

\`\`\`md
${ADR_SOLVED}\`\`\`

labs/docs/src/cart.js:

\`\`\`js
${CART_SOLVED}\`\`\`

For src/utils/tasks.ts, see the documented version in the reference app (stencil-app/src/utils/tasks.ts).
`,
  takeaway: `
Documentation is part of the product: a README that works first time, doc comments that state the contract,
comments that capture the reasons code cannot, and ADRs that remember decisions. Each one saves someone hours,
and usually that someone is you.
`,
};
