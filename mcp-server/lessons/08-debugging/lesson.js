const FILE = 'src/utils/tasks.ts';

export default {
  id: 'debugging',
  title: 'Debugging from a bug report',
  summary: 'Reproduce a reported bug, find the root cause, and fix it without breaking anything else.',
  example: 'src/examples/08-debugging/scores.ts',
  concept: `
Most engineering time goes into understanding existing code, not writing new code. A reliable debugging loop:

1. Reproduce. Make the bug happen on purpose, and write down the exact steps.
2. Narrow down. Which component or function produces the wrong value? Use the browser devtools, console.log,
   or the debugger statement. Check the inputs and outputs of each step.
3. Find the root cause. Ask "why" until you reach the line that is actually wrong, not just where it shows.
4. Fix and verify. Fix the cause, confirm the bug is gone, and confirm nothing else broke.

Read the docs for the APIs involved. Some well-known JavaScript methods change the array you call them on.
`,
  task: `
Bug report from a user:

  "The most important tasks (P1) show at the BOTTOM of the list, I expected them at the top.
   Also, after I click Active and then All, the order of my tasks is different than before."

Reproduce both problems in the browser, find the root cause, and fix it. You may only need to change one line,
but understand why it fixes BOTH symptoms before you move on.
Expected: sorted by priority (P1 first); tasks with the same priority sorted by title A to Z; the original
array is never changed.
`,
  hints: [
    'task-board renders sortTasks(filterTasks(...)). Look at sortTasks in src/utils/tasks.ts. What does a comparator returning a negative number mean?',
    'Two problems on one line: the comparator subtracts in the wrong order, and Array.prototype.sort sorts IN PLACE. With filter "all", filterTasks returns the same array that lives in component state, so sorting changes state directly.',
    'return [...tasks].sort((a, b) => a.priority - b.priority || a.title.localeCompare(b.title));  (copying first, or using tasks.toSorted(...) on modern runtimes, both work).',
  ],
  checks: [
    {
      name: 'Sorts by priority, P1 first',
      run: async ({ importTs }) => {
        const { sortTasks } = await importTs(FILE);
        const out = sortTasks([
          { id: 1, title: 'x', done: false, priority: 3 },
          { id: 2, title: 'y', done: false, priority: 1 },
          { id: 3, title: 'z', done: false, priority: 2 },
        ]).map(t => t.priority);
        return JSON.stringify(out) === '[1,2,3]' || `Expected priorities [1,2,3], got ${JSON.stringify(out)}.`;
      },
    },
    {
      name: 'Ties are sorted by title A to Z',
      run: async ({ importTs }) => {
        const { sortTasks } = await importTs(FILE);
        const out = sortTasks([
          { id: 1, title: 'Beta', done: false, priority: 2 },
          { id: 2, title: 'Alpha', done: false, priority: 2 },
          { id: 3, title: 'Zed', done: false, priority: 1 },
        ]).map(t => t.title);
        return JSON.stringify(out) === '["Zed","Alpha","Beta"]' || `Expected ["Zed","Alpha","Beta"], got ${JSON.stringify(out)}.`;
      },
    },
    {
      name: 'Does not change the input array',
      run: async ({ importTs }) => {
        const { sortTasks } = await importTs(FILE);
        const input = [
          { id: 1, title: 'a', done: false, priority: 3 },
          { id: 2, title: 'b', done: false, priority: 1 },
        ];
        const out = sortTasks(input);
        if (out === input) return 'sortTasks returned the same array it was given. Return a new array.';
        return JSON.stringify(input.map(t => t.id)) === '[1,2]' || 'The input array was reordered. Array.prototype.sort sorts in place; sort a copy.';
      },
    },
  ],
  takeaway: `
The visible symptom (wrong order after switching filters) was far from the cause (a mutating sort in a helper).
Reproducing first and following the data back to its source is what separates a real fix from a patch that
hides the symptom. Mutation bugs like this are common in every language.
`,
};
