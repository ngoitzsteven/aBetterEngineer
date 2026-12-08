import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const LAB = 'labs/debugger';
const labDir = projectDir => path.join(projectDir, LAB);
const TODAY = '2026-03-01';

// 40 tasks. One estimate has a space in it ("1h 30m"), which only shows up as a NaN total.
const ESTIMATES = ['30m', '1h', '2h', '45m', '1h30m', '3h', '15m', '1h15m'];
const TASKS = Array.from({ length: 40 }, (_, i) => {
  const id = i + 1;
  const day = String(((id * 7) % 28) + 1).padStart(2, '0');
  const month = id % 3 === 0 ? '02' : '03';
  return {
    id,
    title: `Task ${id}`,
    done: id % 4 === 0,
    estimate: id === 27 ? '1h 30m' : ESTIMATES[id % ESTIMATES.length],
    due: `2026-${month}-${day}`,
  };
});

const DATA = `// Sample data for the debugger lab: 40 open and finished tasks.
export const tasks = [
${TASKS.map(t => `  ${JSON.stringify(t)},`).join('\n')}
];
`;

const ESTIMATE_BROKEN = `// Time estimates like "2h", "45m" or "1h30m".

/** "2h" -> 120, "45m" -> 45, "1h30m" -> 90. Returns NaN for text it cannot read. */
export function parseMinutes(text) {
  const match = /^(?:(\\d+)h)?(?:(\\d+)m)?$/.exec(text);
  if (!match) return NaN;
  return Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0);
}

/** 90 -> "1h 30m", 45 -> "45m", 120 -> "2h". */
export function formatDuration(minutes) {
  const hours = Math.round(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return \`\${rest}m\`;
  return rest === 0 ? \`\${hours}h\` : \`\${hours}h \${rest}m\`;
}
`;

const ESTIMATE_SOLVED = `// Time estimates like "2h", "45m" or "1h30m".

/** "2h" -> 120, "45m" -> 45, "1h30m" or "1h 30m" -> 90. Returns NaN for text it cannot read. */
export function parseMinutes(text) {
  const match = /^(?:(\\d+)h)?\\s*(?:(\\d+)m)?$/.exec(text.trim());
  if (!match) return NaN;
  return Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0);
}

/** 90 -> "1h 30m", 45 -> "45m", 120 -> "2h". */
export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60); // whole hours only: the rest is shown as minutes
  const rest = minutes % 60;
  if (hours === 0) return \`\${rest}m\`;
  return rest === 0 ? \`\${hours}h\` : \`\${hours}h \${rest}m\`;
}
`;

const REPORT = isOverdue => `// Builds the weekly report: open tasks, overdue tasks and the work remaining.
// Run it with: node report.js   (or debug it: node --inspect-brk report.js)
import { pathToFileURL } from 'node:url';
import { tasks } from './data.js';
import { formatDuration, parseMinutes } from './estimate.js';

/** True when the task is not done and its due date ("YYYY-MM-DD") is before \`now\`. */
export function isOverdue(task, now) {
${isOverdue}
}

export function countOverdue(list, now) {
  return list.filter(task => isOverdue(task, now)).length;
}

export function totalMinutes(list) {
  return list.filter(task => !task.done).reduce((sum, task) => sum + parseMinutes(task.estimate), 0);
}

export function buildReport(list, today) {
  const now = today.getTime();
  return {
    open: list.filter(task => !task.done).length,
    overdue: countOverdue(list, now),
    remaining: formatDuration(totalMinutes(list)),
  };
}

// Only runs when this file is started with node, not when it is imported by a test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(buildReport(tasks, new Date('${TODAY}')));
}
`;
const OVERDUE_BROKEN = '  return !task.done && task.due < now;';
const OVERDUE_SOLVED = '  return !task.done && Date.parse(task.due) < now; // now is a number (milliseconds), so compare numbers';

const TEST = `// Run with: npm test   (or debug it: node --inspect-brk --test)
import assert from 'node:assert/strict';
import test from 'node:test';
import { formatDuration, parseMinutes } from './estimate.js';

test('parseMinutes reads hours, minutes and both', () => {
  assert.equal(parseMinutes('2h'), 120);
  assert.equal(parseMinutes('45m'), 45);
  assert.equal(parseMinutes('1h30m'), 90);
});

test('formatDuration shows hours and minutes', () => {
  assert.equal(formatDuration(120), '2h');
  assert.equal(formatDuration(90), '1h 30m');
  assert.equal(formatDuration(45), '45m');
});
`;

const PACKAGE = {
  name: 'debugger-lab',
  private: true,
  type: 'module',
  scripts: {
    report: 'node report.js',
    test: 'node --test',
    'debug:report': 'node --inspect-brk report.js',
    'debug:test': 'node --inspect-brk --test',
  },
};

const LAUNCH = {
  version: '0.2.0',
  configurations: [
    { type: 'node', request: 'launch', name: 'Debug report', program: '${workspaceFolder}/report.js' },
    { type: 'node', request: 'launch', name: 'Debug tests', runtimeArgs: ['--test'], cwd: '${workspaceFolder}' },
  ],
};

const README = `# Debugger lab

A small Node project for practising with a debugger. It is separate from the task board.

- npm run report   prints the weekly report (it is wrong)
- npm test         runs the unit tests (one fails)

Debug in VS Code: open THIS folder, set a breakpoint, and pick "Debug report" or "Debug tests" in the Run and Debug panel.
Debug in Chrome: npm run debug:report, open chrome://inspect, and click "inspect" under Remote Target.
`;

async function setup(projectDir) {
  const dir = labDir(projectDir);
  await fs.rm(dir, { recursive: true, force: true });
  const files = {
    'README.md': README,
    'package.json': JSON.stringify(PACKAGE, null, 2) + '\n',
    '.vscode/launch.json': JSON.stringify(LAUNCH, null, 2) + '\n',
    'data.js': DATA,
    'estimate.js': ESTIMATE_BROKEN,
    'estimate.test.js': TEST,
    'report.js': REPORT(OVERDUE_BROKEN),
  };
  for (const [rel, content] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(dir, rel)), { recursive: true });
    await fs.writeFile(path.join(dir, rel), content);
  }
}

async function solve(projectDir) {
  const dir = labDir(projectDir);
  await fs.writeFile(path.join(dir, 'estimate.js'), ESTIMATE_SOLVED);
  await fs.writeFile(path.join(dir, 'report.js'), REPORT(OVERDUE_SOLVED));
}

/**
 * Imports a lab module from a fresh copy of the lab's .js files, so a long-running server
 * never sees a cached older version of a file the student has since edited.
 */
async function importLab(projectDir, file) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'abe-debugger-'));
  try {
    for (const name of await fs.readdir(labDir(projectDir))) {
      if (name.endsWith('.js')) await fs.copyFile(path.join(labDir(projectDir), name), path.join(tmp, name));
    }
    await fs.writeFile(path.join(tmp, 'package.json'), '{ "type": "module" }');
    return await import(pathToFileURL(path.join(tmp, file)).href);
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
}

const json = v => JSON.stringify(v);

export default {
  id: 'debugger',
  title: 'Using a debugger',
  summary: 'Use breakpoints, conditional breakpoints, the call stack and a debugged test run to fix three bugs in a Node script.',
  example: 'src/examples/17-debugger/walkthrough.md',
  sandbox: LAB,
  concept: `
A debugger pauses your program on a line so you can look at every variable, then run it one step at a time.
It finds bugs faster than adding console.log and re-running.

  - Breakpoint: click next to a line number (or write debugger; in the code). Execution stops there.
  - Conditional breakpoint: only stops when an expression is true, e.g. task.id === 27. Essential in loops.
  - Logpoint: prints a message without stopping and without editing the code.
  - Step over (next line), step into (enter the function call), step out (finish this function).
  - Call stack: the chain of functions that led here. Click a frame to see ITS variables.
  - Watch expressions and the console evaluate anything in the paused scope.
  - Node: node --inspect-brk file.js, then chrome://inspect, or a VS Code launch configuration.
  - Tests: run the test runner under the debugger and break inside the failing test.
`,
  task: `
start_lesson created a small Node project in labs/debugger. Open that folder in VS Code (or use
npm run debug:report with chrome://inspect). Run npm run report and npm test to see the problems:

1. "remaining" in the report is "NaNh NaNm". The estimates are fine for 39 of the 40 tasks. Put a breakpoint in
   totalMinutes' reduce and make it CONDITIONAL, so it only stops for the task whose estimate cannot be read
   (condition: Number.isNaN(parseMinutes(task.estimate))). Then fix parseMinutes so it reads that estimate too.
2. "overdue" is always 0, but several tasks are past due. Break inside isOverdue, look at the values of
   task.due and now, and walk up the call stack to see where now comes from. Fix the comparison.
3. npm test fails for formatDuration. Debug the test run, step into formatDuration, and find the wrong
   assumption in how it works out the hours.

Write down what the debugger showed you for each one: that is the skill this lesson is about.
`,
  hints: [
    'Open src/examples/17-debugger/walkthrough.md. It shows the same three moves (conditional breakpoint, climbing the call stack, debugging a test) on a different bug, step by step.',
    '1: the odd task is id 27, estimate "1h 30m": the pattern does not allow a space. 2: now is a number of milliseconds (buildReport calls today.getTime()), task.due is a string; comparing them is always false. 3: watch Math.round(minutes / 60) for 90 and 45.',
    '1: /^(?:(\\d+)h)?\\s*(?:(\\d+)m)?$/ and .exec(text.trim()).  2: return !task.done && Date.parse(task.due) < now;  3: const hours = Math.floor(minutes / 60);',
  ],
  checks: [
    {
      name: 'parseMinutes reads every estimate, so the total is a number',
      run: async ({ projectDir }) => {
        const { parseMinutes } = await importLab(projectDir, 'estimate.js');
        const cases = { '2h': 120, '45m': 45, '1h30m': 90, '1h 30m': 90 };
        for (const [text, expected] of Object.entries(cases)) {
          const got = parseMinutes(text);
          if (got !== expected) return `parseMinutes(${json(text)}) should be ${expected}, got ${got}.`;
        }
        const { totalMinutes } = await importLab(projectDir, 'report.js');
        const total = totalMinutes(TASKS);
        return Number.isFinite(total) || `totalMinutes on the lab data is still ${total}.`;
      },
    },
    {
      name: 'isOverdue counts tasks that are past due',
      run: async ({ projectDir }) => {
        const { buildReport } = await importLab(projectDir, 'report.js');
        const expected = TASKS.filter(t => !t.done && t.due < TODAY).length;
        const got = buildReport(TASKS, new Date(TODAY)).overdue;
        return got === expected || `Expected ${expected} overdue tasks on ${TODAY}, got ${got}.`;
      },
    },
    {
      name: 'formatDuration shows whole hours and the remaining minutes',
      run: async ({ projectDir }) => {
        const { formatDuration } = await importLab(projectDir, 'estimate.js');
        const cases = { 0: '0m', 45: '45m', 90: '1h 30m', 120: '2h', 150: '2h 30m', 179: '2h 59m' };
        for (const [minutes, expected] of Object.entries(cases)) {
          const got = formatDuration(Number(minutes));
          if (got !== expected) return `formatDuration(${minutes}) should be ${json(expected)}, got ${json(got)}.`;
        }
        return true;
      },
    },
  ],
  setup,
  solve,
  solution: `
labs/debugger/estimate.js:

\`\`\`js
${ESTIMATE_SOLVED}\`\`\`

labs/debugger/report.js, in isOverdue:

\`\`\`js
${OVERDUE_SOLVED}
\`\`\`

What the debugger shows:
1. A conditional breakpoint on the reduce line with Number.isNaN(parseMinutes(task.estimate)) stops at task 27, estimate "1h 30m".
   Stepping into parseMinutes shows the regex returns null for it.
2. Paused in isOverdue, task.due is "2026-02-22" (a string) and now is 1772323200000 (a number). Comparing
   them converts the string to NaN, so the result is always false. The call stack shows buildReport passed
   today.getTime().
3. In the test, formatDuration(90) computes hours = Math.round(1.5) = 2. The code assumed hours would be
   rounded down.
`,
  takeaway: `
Breakpoints, conditions and the call stack let you see exactly what the program is doing instead of
guessing. The same tools work in the browser DevTools for front-end code (Sources panel, with the Network
panel for requests) and in Node for back-end code and tests, which you will use throughout the back-end lessons.
`,
};
