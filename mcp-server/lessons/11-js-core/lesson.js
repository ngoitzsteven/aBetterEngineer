const FILE = 'src/utils/board-helpers.ts';

const tasks = () => [
  { id: 7, title: 'A', done: false, priority: 1 },
  { id: 8, title: 'B', done: false, priority: 2 },
  { id: 9, title: 'C', done: true, priority: 3 },
];

export default {
  id: 'js-core',
  title: 'JavaScript core: scope, closures, this and copies',
  summary: 'Fix four bugs that come from JavaScript itself: var in loops, lost this, shallow copies and truthiness.',
  example: 'src/examples/11-js-core/playlist.ts',
  concept: `
Most bugs blamed on a framework are really JavaScript behaving exactly as specified.

  - Scope: var is scoped to the function, let/const to the block. A closure created in a loop over var
    sees the ONE shared variable, so every closure sees its final value.
  - Closures: a function remembers the variables around it, not their values at the time it was made.
  - this: decided by HOW a method is called. obj.method() has this = obj; passing obj.method as a callback
    calls it bare, so this is undefined. Arrow functions do not have their own this.
  - Copies: spread ({ ...obj }) copies one level. Nested arrays and objects are still shared.
    structuredClone(obj) makes a deep copy.
  - Truthiness: 0, '', NaN, null, undefined and false are all falsy. if (value) treats 0 as "missing".
`,
  task: `
src/utils/board-helpers.ts has four bugs. Each function has a doc comment saying what it should do.

1. makeClickHandlers: every handler should return the id of its own task. Right now they all crash.
2. viewAll: should count every task. Right now it throws because view() loses its "this".
3. draftFrom: editing the draft's tags also changes the original task. Make a real (deep) copy.
4. priorityLabel: priority 0 shows "No priority". Only null and undefined mean "no priority".
`,
  hints: [
    'Open src/examples/11-js-core/playlist.ts. It shows each of the four traps in a music playlist, with the fix next to the bug.',
    '1: change var to let. 2: wrap the method in an arrow function so it is called on the counter. 3: structuredClone, or copy the tags array as well. 4: compare against null and undefined instead of using !priority.',
    '1: for (let i = 0; ...).  2: tasks.forEach(task => counter.view(task));  3: return structuredClone(task);  4: if (priority === null || priority === undefined) return \'No priority\';',
  ],
  checks: [
    {
      name: 'each click handler returns its own task id',
      run: async ({ importTs }) => {
        const { makeClickHandlers } = await importTs(FILE);
        let ids;
        try {
          ids = makeClickHandlers(tasks()).map(h => h());
        } catch (err) {
          return `Calling a handler threw "${err.message}". Which i does each closure see after the loop has finished?`;
        }
        return JSON.stringify(ids) === '[7,8,9]' || `Expected [7,8,9], got ${JSON.stringify(ids)}.`;
      },
    },
    {
      name: 'viewAll keeps "this" and counts every task',
      run: async ({ importTs }) => {
        const { viewAll, ViewCounter } = await importTs(FILE);
        let count;
        try {
          count = viewAll(tasks(), new ViewCounter());
        } catch (err) {
          return `viewAll threw "${err.message}". The method was called without its object.`;
        }
        return count === 3 || `Expected a count of 3, got ${count}.`;
      },
    },
    {
      name: 'draftFrom returns a deep copy',
      run: async ({ importTs }) => {
        const { draftFrom } = await importTs(FILE);
        const original = { id: 1, title: 'Write docs', done: false, priority: 2, tags: ['work'] };
        const draft = draftFrom(original);
        if (draft === original) return 'draftFrom returned the same object, not a copy.';
        if (JSON.stringify(draft) !== JSON.stringify(original)) return 'The draft should start with the same values as the original.';
        draft.title = 'Changed';
        draft.tags.push('urgent');
        if (original.title !== 'Write docs') return 'Changing the draft title changed the original.';
        return JSON.stringify(original.tags) === '["work"]' || 'Adding a tag to the draft also added it to the original. The tags array is shared.';
      },
    },
    {
      name: 'priorityLabel treats 0 as a real priority',
      run: async ({ importTs }) => {
        const { priorityLabel } = await importTs(FILE);
        const got = [0, 1, null, undefined].map(priorityLabel);
        const expected = ['P0', 'P1', 'No priority', 'No priority'];
        return JSON.stringify(got) === JSON.stringify(expected) || `For 0, 1, null, undefined expected ${JSON.stringify(expected)}, got ${JSON.stringify(got)}.`;
      },
    },
  ],
  takeaway: `
These four rules (block scope, closures capture variables, this depends on the call, spread is shallow) and
the falsy values explain a large share of real bugs in front-end and Node code alike. When something "makes no
sense", check which variable a closure captured, how the function was called, and whether data is shared.
`,
};
