import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

// The student writes tests. We grade them like mutation testing: the tests must pass on the real code,
// and must FAIL on each "mutant", a copy of the code with one realistic bug planted in it.

const SOURCES = ['src/utils/tasks.ts', 'src/utils/stats.ts', 'src/utils/due.ts', 'src/services/api.ts'];

const SUITES = {
  tasks: { test: 'src/utils/tasks.test.ts', source: 'src/utils/tasks.ts' },
  stats: { test: 'src/utils/stats.test.ts', source: 'src/utils/stats.ts' },
  due: { test: 'src/utils/due.test.ts', source: 'src/utils/due.ts' },
  api: { test: 'src/services/api.test.ts', source: 'src/services/api.ts' },
};

/** Each mutant: which suite catches it, a description for the student, and a text replacement in the source. */
export const MUTANTS = [
  { suite: 'tasks', name: 'filterTasks("done") returns the open tasks', from: "if (filter === 'done') return tasks.filter(t => t.done);", to: "if (filter === 'done') return tasks.filter(t => !t.done);" },
  { suite: 'tasks', name: 'countRemaining counts every task', from: 'return tasks.filter(t => !t.done).length;', to: 'return tasks.length;' },
  { suite: 'tasks', name: 'sortTasks puts the highest priority number first', from: 'a.priority - b.priority', to: 'b.priority - a.priority' },
  { suite: 'tasks', name: 'sortTasks sorts the input array in place', from: 'return [...tasks].sort(', to: 'return tasks.sort(' },
  { suite: 'tasks', name: 'sortTasks ignores the title for equal priorities', from: ' || a.title.localeCompare(b.title)', to: '' },
  { suite: 'tasks', name: 'toggleTask mutates the task', from: 'return tasks.map(t => (t.id === id ? { ...t, done: !t.done } : t));', to: 'return tasks.map(t => { if (t.id === id) t.done = !t.done; return t; });' },
  { suite: 'tasks', name: 'createTask does not trim the title', from: 'title: title.trim()', to: 'title: title' },
  { suite: 'tasks', name: 'createTask uses length + 1 as the id', from: 'tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1', to: 'tasks.length + 1' },
  { suite: 'stats', name: 'summarize does not round the percentage', from: 'Math.round((done / total) * 100)', to: '(done / total) * 100' },
  { suite: 'stats', name: 'summarize returns NaN for an empty list', from: 'total === 0 ? 0 : ', to: '' },
  { suite: 'stats', name: 'openByPriority includes finished tasks', from: 'groupByPriority(tasks.filter(t => !t.done))', to: 'groupByPriority(tasks)' },
  { suite: 'stats', name: 'openByPriority sorts priorities as text (10 before 2)', from: '.sort((a, b) => a - b)', to: '.sort()' },
  { suite: 'due', name: 'dueLabel calls today "overdue"', from: 'if (due < today)', to: 'if (due <= today)' },
  { suite: 'due', name: 'dueLabel uses the UTC date instead of the local date', from: 'const today = localToday();', to: 'const today = new Date().toISOString().slice(0, 10);' },
  { suite: 'due', name: 'dueLabel calls future dates "overdue"', from: "return 'upcoming';", to: "return 'overdue';" },
  { suite: 'api', name: 'loadTasks ignores error statuses', from: 'if (!response.ok) {', to: 'if (false) {' },
  { suite: 'api', name: 'loadTasks returns an empty list instead of the data', from: 'return response.json();', to: 'return [];' },
];

const vitestBin = dir => path.join(dir, 'node_modules', '.bin', process.platform === 'win32' ? 'vitest.cmd' : 'vitest');

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

/** Copies files from the project into dir, optionally replacing one source with mutated text. */
async function writeVariant(projectDir, dir, files, override = {}) {
  for (const rel of files) {
    const dest = path.join(dir, rel);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    if (override[rel] !== undefined) await fs.writeFile(dest, override[rel]);
    else if (await exists(path.join(projectDir, rel))) await fs.copyFile(path.join(projectDir, rel), dest);
  }
}

function runVitest(projectDir, root, outFile) {
  return new Promise(resolve => {
    // TZ is fixed so that a test which depends on the machine's time zone behaves the same everywhere.
    const child = spawn(vitestBin(projectDir), ['run', '--root', root, '--reporter=json', `--outputFile=${outFile}`], {
      cwd: projectDir,
      env: { ...process.env, TZ: 'America/Los_Angeles', CI: '1' },
      shell: process.platform === 'win32',
    });
    let output = '';
    child.stdout.on('data', d => (output += d));
    child.stderr.on('data', d => (output += d));
    const timer = setTimeout(() => child.kill(), 120_000);
    child.on('close', () => {
      clearTimeout(timer);
      resolve(output);
    });
  });
}

/**
 * Builds the original plus every mutant under .abe/mutants and runs them all in ONE vitest run.
 * Returns { error } or { original: { suite: {pass, message} }, survived: { suite: [names] } }.
 */
async function mutationRun(projectDir) {
  if (!(await exists(vitestBin(projectDir)))) return { error: 'Vitest is not installed in the project. Run npm install in the project folder, then check again.' };
  const root = path.join(projectDir, '.abe', 'mutants');
  await fs.rm(root, { recursive: true, force: true });
  const tests = Object.values(SUITES).map(s => s.test);
  await writeVariant(projectDir, path.join(root, 'original'), [...SOURCES, ...tests]);
  for (const [i, m] of MUTANTS.entries()) {
    const source = SUITES[m.suite].source;
    const text = await fs.readFile(path.join(projectDir, source), 'utf8');
    // The mutant is applied to the student's copy of the source. If the line was changed, the mutant is skipped.
    if (!text.includes(m.from)) continue;
    await writeVariant(projectDir, path.join(root, `m${i}`), [...SOURCES, SUITES[m.suite].test], { [source]: text.replace(m.from, m.to) });
  }
  const outFile = path.join(root, 'result.json');
  const output = await runVitest(projectDir, root, outFile);
  let report;
  try {
    report = JSON.parse(await fs.readFile(outFile, 'utf8'));
  } catch {
    return { error: `Vitest did not produce results:\n${output.split('\n').slice(-20).join('\n')}` };
  }
  const resultFor = (variant, rel) =>
    report.testResults.find(r => path.relative(root, r.name).split(path.sep).join('/') === `${variant}/${rel}`);
  const original = {};
  for (const [suite, { test }] of Object.entries(SUITES)) {
    const r = resultFor('original', test);
    const failed = (r?.assertionResults ?? []).filter(a => a.status !== 'passed');
    const count = (r?.assertionResults ?? []).length;
    original[suite] = {
      exists: await exists(path.join(projectDir, test)),
      pass: r?.status === 'passed' && count > 0,
      count,
      message: r ? (failed.map(a => `${a.fullName}: ${(a.failureMessages ?? []).join(' ').split('\n')[0]}`).join('; ') || r.message || '') : 'No result',
    };
  }
  const survived = {};
  for (const [i, m] of MUTANTS.entries()) {
    const r = resultFor(`m${i}`, SUITES[m.suite].test);
    if (r && r.status === 'passed') (survived[m.suite] ??= []).push(m.name);
  }
  return { original, survived };
}

// check_work runs the four checks one after another; share one vitest run between them, as long as
// none of the files involved has changed.
let cache = { key: '', promise: null };
async function results(projectDir) {
  const files = [...SOURCES, ...Object.values(SUITES).map(s => s.test)];
  const contents = await Promise.all(files.map(rel => fs.readFile(path.join(projectDir, rel), 'utf8').catch(() => '')));
  const key = JSON.stringify([projectDir, contents]);
  if (cache.key !== key) cache = { key, promise: mutationRun(projectDir) };
  return cache.promise;
}

/** Shared grading for one suite: exists, passes on the real code, and kills every mutant. */
async function grade(projectDir, suite) {
  const res = await results(projectDir);
  if (res.error) return res.error;
  const o = res.original[suite];
  if (!o.exists) return `${SUITES[suite].test} does not exist.`;
  if (!o.pass) return `The tests in ${SUITES[suite].test} should pass on the real code${o.count ? '' : ' (no tests ran)'}: ${o.message}`;
  const missed = res.survived[suite] ?? [];
  return missed.length === 0 || `Your tests still pass when the code has these bugs, so they would not catch them:\n        - ${missed.join('\n        - ')}`;
}

export default {
  id: 'testing',
  title: 'Front-end testing',
  summary: 'Write unit tests with Vitest that catch real bugs: edge cases, behaviour instead of snapshots, fake time, and a mocked fetch.',
  example: 'src/examples/23-testing/cart.test.ts',
  needsInstall: true,
  concept: `
Automated tests let you change code without fear: they check the behaviour for you, in seconds.

  - The test pyramid: many fast unit tests (pure functions), fewer component tests, a few end-to-end tests.
  - Arrange, act, assert: build the input, call the code, check the result.
  - Test behaviour, not implementation: assert on what a user or caller sees (exact values), not on how
    the code is written. Snapshot tests only prove that output did not change, not that it is right.
  - Edge cases: empty lists, ties, boundaries (today vs yesterday), and that inputs are not mutated.
  - Control what you do not own: fake the clock (vi.useFakeTimers, vi.setSystemTime) and the network
    (vi.stubGlobal('fetch', vi.fn(...))) so tests are fast and never flaky.

A good test FAILS when the code is wrong. check_work proves that by planting bugs ("mutants") in a copy of
the code and checking that your tests catch each one.
`,
  task: `
The project now uses Vitest: run npm install once, then npm test (or npx vitest for watch mode).
Four test files need work. Do not change the code under test, only the .test.ts files:

1. src/utils/tasks.test.ts has one meaningless test. Test filterTasks, countRemaining, sortTasks, toggleTask
   and createTask, including edge cases: ties, empty lists, ids, trimming, and that inputs are not mutated.
2. src/utils/stats.test.ts only uses snapshots, which happily record wrong output. Replace them with
   assertions on exact values (toEqual, toBe), including an empty list and priorities 2 and 10.
3. src/utils/due.test.ts depends on the real clock (and on UTC vs local time), so it is flaky. Use fake timers
   and set the time yourself; test today, yesterday and tomorrow, including late in the evening.
4. src/services/api.test.ts calls the real fetch. Replace fetch with a fake, test the success case and that a
   non-ok status throws.

check_work lists any planted bug your tests do not catch.
`,
  hints: [
    'Open src/examples/23-testing/cart.test.ts. It tests a shopping cart with exact assertions, a "does not mutate" check, fake timers and a mocked fetch.',
    'For each function ask "what could go wrong?": wrong order, mutation, off-by-one, empty input, rounding. Write one small test per answer. For time: beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 0, 31, 23, 30)); }) uses LOCAL time. For fetch: vi.stubGlobal(\'fetch\', vi.fn(async () => new Response(JSON.stringify(data), { status: 200 }))).',
    'Typical misses: sorting ties by title (two tasks with the same priority), sortTasks or toggleTask changing the input (keep a copy and compare), createTask ids with gaps ([3, 7] should give 8), "P10" sorting after "P2", 1 of 3 done = 33 (rounded), an empty list = 0, and the evening of the last day (local date vs UTC date).',
  ],
  checks: [
    { name: 'tasks.test.ts catches bugs in tasks.ts', run: ({ projectDir }) => grade(projectDir, 'tasks') },
    {
      name: 'stats.test.ts asserts behaviour instead of snapshots',
      run: async ({ projectDir, src }) => {
        const code = await src(SUITES.stats.test).catch(() => '');
        if (/toMatch(Inline)?Snapshot/.test(code)) return 'stats.test.ts still uses snapshots. Assert on exact values instead.';
        return grade(projectDir, 'stats');
      },
    },
    {
      name: 'due.test.ts fakes the clock',
      run: async ({ projectDir, src }) => {
        const code = await src(SUITES.due.test).catch(() => '');
        if (!/setSystemTime|useFakeTimers/.test(code)) return 'Use vi.useFakeTimers() and vi.setSystemTime(...) so the test does not depend on the real date.';
        return grade(projectDir, 'due');
      },
    },
    { name: 'api.test.ts mocks fetch', run: ({ projectDir }) => grade(projectDir, 'api') },
  ],
  takeaway: `
Tests are only as good as the bugs they catch. Assert exact behaviour, cover the edges, check that inputs are
not mutated, and take control of time and the network. The same skills carry over to component tests, API
tests and end-to-end tests in later lessons, and mutation testing tools (like Stryker) automate the grading
you just saw.
`,
};
