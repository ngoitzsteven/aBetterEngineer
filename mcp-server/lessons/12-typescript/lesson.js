import path from 'node:path';
import ts from 'typescript';

const FILE = 'src/utils/validate.ts';
const json = v => JSON.stringify(v);
const task = (id, priority = 2) => ({ id, title: `T${id}`, done: false, priority });

/** Type-checks one project file with `strict: true` and returns its errors as readable lines. */
function strictErrors(projectDir, rel) {
  const file = path.join(projectDir, rel);
  const program = ts.createProgram([file], {
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Node10,
    lib: ['lib.es2022.d.ts'],
    types: [],
  });
  return ts
    .getPreEmitDiagnostics(program)
    .filter(d => d.file && path.resolve(d.file.fileName) === path.resolve(file))
    .map(d => {
      const { line } = d.file.getLineAndCharacterOfPosition(d.start ?? 0);
      return `line ${line + 1}: ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`;
    });
}

export default {
  id: 'typescript',
  title: 'TypeScript fundamentals',
  summary: 'Replace any with precise types, use a literal union, narrow unknown JSON and handle undefined under strict mode.',
  example: 'src/examples/12-typescript/shapes.ts',
  concept: `
TypeScript describes the shape of your data so the compiler can find mistakes before the code runs.

  - Basic types: number, string, boolean, arrays (Task[]), objects (interface / type), functions.
  - Literal unions: type Size = 'S' | 'M' | 'L' allows exactly those values.
  - any switches checking OFF. unknown means "could be anything, prove it first".
  - Narrowing: typeof, Array.isArray, === and truthiness checks tell the compiler what a value is
    inside an if. A type guard (value is Task) packages that check into a reusable function.
  - strict mode (strictNullChecks): undefined and null are not silently allowed. find() returns
    Task | undefined, and the compiler makes you handle the undefined case.

Types only exist at compile time. Data from an API is not checked by TypeScript, so validate it.
`,
  task: `
src/utils/validate.ts checks task data loaded from outside the app. It uses any everywhere and trusts
whatever it gets. Fix it so the file compiles under strict mode and behaves correctly:

1. Priority must be the literal union 1 | 2 | 3, and isPriority must only accept those numbers.
2. Replace every any with unknown and narrow it: isTask checks that the value is a non-null object with
   a number id, string title, boolean done and a valid priority.
3. parseTasks(json: unknown) throws an Error if json is not an array, and drops items that fail isTask.
4. titleOf returns "(deleted task)" when no task has that id, instead of crashing.
`,
  hints: [
    'Open src/examples/12-typescript/shapes.ts. It shows a literal union, a type guard on unknown, Array.isArray, and handling find() returning undefined.',
    'Priority: type Priority = 1 | 2 | 3. isTask: start with typeof value !== "object" || value === null, then cast to Record<string, unknown> and check each field with typeof. parseTasks: Array.isArray(json), then json.filter(isTask). titleOf: store the find() result and check it before reading .title.',
    'isTask: if (typeof value !== \'object\' || value === null) return false; const v = value as Record<string, unknown>; return typeof v.id === \'number\' && typeof v.title === \'string\' && typeof v.done === \'boolean\' && isPriority(v.priority);  titleOf: const task = tasks.find(t => t.id === id); return task ? task.title : \'(deleted task)\';',
  ],
  checks: [
    {
      name: 'Priority is the literal union 1 | 2 | 3',
      run: async ({ src, importTs }) => {
        const code = await src(FILE);
        if (!/type\s+Priority\s*=\s*\|?\s*[123](\s*\|\s*[123]){2}\s*;/.test(code)) return 'Declare Priority as a union of the literal values 1, 2 and 3.';
        const { isPriority } = await importTs(FILE);
        const got = [1, 2, 3, 0, 4, 2.5, '2', null].map(isPriority);
        return json(got) === json([true, true, true, false, false, false, false, false]) || `isPriority should accept only 1, 2 and 3. For 1, 2, 3, 0, 4, 2.5, '2', null it returned ${json(got)}.`;
      },
    },
    {
      name: 'No any: outside data is unknown and narrowed by isTask',
      run: async ({ src, importTs }) => {
        const code = await src(FILE);
        if (/\bany\b/.test(code)) return 'validate.ts still uses any. Use unknown and narrow it.';
        const { isTask } = await importTs(FILE);
        const bad = [null, undefined, 5, 'task', {}, { id: '1', title: 'x', done: false, priority: 1 }, { id: 1, title: 'x', done: 'no', priority: 1 }, { id: 1, title: 'x', done: false, priority: 9 }];
        const accepted = bad.filter(v => { try { return isTask(v); } catch { return 'threw'; } });
        if (accepted.length) return `isTask accepted or crashed on invalid values: ${json(accepted)}.`;
        return isTask(task(1)) === true || 'isTask rejected a valid task.';
      },
    },
    {
      name: 'parseTasks throws for non-arrays and drops invalid items',
      run: async ({ importTs }) => {
        const { parseTasks } = await importTs(FILE);
        for (const input of [{ tasks: [] }, 'oops', null]) {
          let threw = false;
          try { parseTasks(input); } catch { threw = true; }
          if (!threw) return `parseTasks(${json(input)}) should throw an Error.`;
        }
        const out = parseTasks([task(1), { id: 2 }, null, task(3, 1)]);
        return json(out?.map(t => t.id)) === '[1,3]' || `Expected only the valid tasks (ids [1,3]), got ${json(out)}.`;
      },
    },
    {
      name: 'titleOf handles a missing task',
      run: async ({ importTs }) => {
        const { titleOf } = await importTs(FILE);
        const list = [task(1), task(2)];
        if (titleOf(list, 2) !== 'T2') return 'titleOf should return the title of the matching task.';
        let out;
        try { out = titleOf(list, 99); } catch (err) { return `titleOf(list, 99) threw "${err.message}". find() returned undefined.`; }
        return out === '(deleted task)' || `Expected "(deleted task)" for a missing id, got ${json(out)}.`;
      },
    },
    {
      name: 'validate.ts compiles with strict: true',
      run: async ({ projectDir }) => {
        const errors = strictErrors(projectDir, FILE);
        return errors.length === 0 || `Strict mode errors:\n      ${errors.join('\n      ')}`;
      },
    },
  ],
  takeaway: `
Types are a contract the compiler checks for you, but only for code it can see. At the edges of a program
(HTTP responses, files, user input, localStorage) the data is really unknown, so you validate it once and
let precise types carry that knowledge everywhere else. Libraries such as zod do this at scale; the MCP
server in this repo uses zod for exactly this.
`,
};
