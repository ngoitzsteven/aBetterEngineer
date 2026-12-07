const FILE = 'src/utils/tasks.ts';

const sample = () => [
  { id: 1, title: 'A', done: true, priority: 1 },
  { id: 2, title: 'B', done: false, priority: 2 },
  { id: 3, title: 'C', done: false, priority: 3 },
];

const ids = list => JSON.stringify(list.map(t => t.id));

export default {
  id: 'logic',
  title: 'Pure functions and business logic',
  summary: 'Write filtering and counting logic as small pure functions, separate from the UI.',
  example: 'src/examples/06-logic/orders.ts',
  concept: `
Keep "what the app decides" separate from "how it looks". Business rules (which tasks are visible, how many are
left) belong in plain functions, not inside render().

A pure function:
  - returns the same output for the same input,
  - does not change its inputs (no mutation),
  - has no side effects (no DOM, network, timers, globals).

Pure functions are the easiest code to read, test and reuse: you can call them from a component today, from a
back end tomorrow, and from a unit test right now. That is exactly how check_work tests this lesson: it imports
your file and calls your functions with sample data.

Useful array methods: filter (keep some items), map (transform each item), reduce (combine into one value),
and .length.
`,
  task: `
The app crashes because two functions in src/utils/tasks.ts throw "not implemented". Read the error in the
browser console first: learning to read errors is part of the job.

Implement:
1. filterTasks(tasks, filter): 'all' returns every task, 'active' the ones not done, 'done' the ones done.
2. countRemaining(tasks): the number of tasks not done.
Neither function may modify the array it receives.
`,
  hints: [
    'Array.prototype.filter returns a NEW array containing only the items for which your callback returns true. It never changes the original.',
    "filterTasks: if (filter === 'active') return tasks.filter(t => !t.done); handle 'done' the same way, otherwise return all tasks. countRemaining can reuse the same idea plus .length.",
    "export function filterTasks(tasks, filter) { if (filter === 'active') return tasks.filter(t => !t.done); if (filter === 'done') return tasks.filter(t => t.done); return tasks; }  export function countRemaining(tasks) { return tasks.filter(t => !t.done).length; }",
  ],
  checks: [
    {
      name: "filterTasks(tasks, 'all') returns every task",
      run: async ({ importTs }) => {
        const { filterTasks } = await importTs(FILE);
        const out = filterTasks(sample(), 'all');
        return ids(out) === '[1,2,3]' || `Expected ids [1,2,3], got ${ids(out)}.`;
      },
    },
    {
      name: "filterTasks(tasks, 'active') returns only tasks not done",
      run: async ({ importTs }) => {
        const { filterTasks } = await importTs(FILE);
        const out = filterTasks(sample(), 'active');
        return ids(out) === '[2,3]' || `Expected ids [2,3], got ${ids(out)}.`;
      },
    },
    {
      name: "filterTasks(tasks, 'done') returns only done tasks",
      run: async ({ importTs }) => {
        const { filterTasks } = await importTs(FILE);
        const out = filterTasks(sample(), 'done');
        return ids(out) === '[1]' || `Expected ids [1], got ${ids(out)}.`;
      },
    },
    {
      name: 'filterTasks does not modify its input',
      run: async ({ importTs }) => {
        const { filterTasks } = await importTs(FILE);
        const input = sample();
        const before = JSON.stringify(input);
        filterTasks(input, 'active');
        filterTasks(input, 'done');
        return JSON.stringify(input) === before || 'The input array or its tasks changed. Use filter, which returns a new array.';
      },
    },
    {
      name: 'countRemaining counts tasks not done',
      run: async ({ importTs }) => {
        const { countRemaining } = await importTs(FILE);
        const a = countRemaining(sample());
        const b = countRemaining([]);
        if (a !== 2) return `Expected 2 for the sample, got ${a}.`;
        return b === 0 || `Expected 0 for an empty list, got ${b}.`;
      },
    },
  ],
  takeaway: `
Separating logic from presentation is the habit that makes code testable. When a bug report comes in, a pure
function can be reproduced with one line of input and fixed with confidence. Back-end services are mostly this
same kind of code.
`,
};
