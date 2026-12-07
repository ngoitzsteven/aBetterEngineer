const FILE = 'src/utils/stats.ts';

const t = (id, title, priority, done = false) => ({ id, title, priority, done });
const sample = () => [t(1, 'A', 2), t(2, 'B', 1, true), t(3, 'C', 1), t(4, 'D', 2), t(5, 'E', 3, true)];
const json = v => JSON.stringify(v);

/** Runs fn on a sample and fails if the sample was changed. */
async function untouched(fn) {
  const input = sample();
  const before = json(input);
  const out = fn(input);
  return { out, mutated: json(input) !== before };
}

export default {
  id: 'data',
  title: 'Data manipulation',
  summary: 'Transform, filter, group, aggregate and reshape data with map, filter, reduce and sort.',
  example: 'src/examples/07-data/sales.ts',
  concept: `
Much of any program is turning data from one shape into another: a list of tasks into a count, a percentage,
a grouped report, or lines of text for the screen.

The core toolkit, all returning NEW data:
  - map:     transform every item (same length)
  - filter:  keep some items
  - reduce:  combine items into one value: a number, or an object (grouping)
  - sort:    order items. It mutates, so sort a copy: [...list].sort(...)
  - Object.keys / Object.entries: turn an object back into an array you can map over

Real tasks chain these: filter, then group, then sort the groups, then map to output. Write each step so it
does one thing, and check the shape of the data after each step.

`,
  task: `
The board's summary ("33% done" and the open tasks per priority) is missing: three functions in
src/utils/stats.ts throw "not implemented". Each has a doc comment with an example of the expected output.

1. summarize(tasks): total, done, remaining and percentDone (rounded to a whole number, 0 for no tasks).
2. groupByPriority(tasks): an object keyed by priority, each value the tasks with that priority, in order.
3. openByPriority(tasks): for tasks NOT done, one string per priority like "P1: C" (lowest number first,
   titles joined with ", ").
Do not modify the input array or its tasks.
`,
  hints: [
    'Open src/examples/07-data/sales.ts. revenue and percentFruit show counting and percentages, groupByCategory shows grouping with reduce, topSellers shows chaining.',
    'summarize: filter(t => t.done).length, then Math.round((done / total) * 100) with a guard for total === 0. groupByPriority: reduce into {} where each step copies the existing group and adds the task. openByPriority: filter not done, group, Object.keys(groups).map(Number).sort((a, b) => a - b), then map each priority to a string.',
    'groupByPriority: return tasks.reduce((groups, task) => ({ ...groups, [task.priority]: [...(groups[task.priority] ?? []), task] }), {});  openByPriority: const groups = groupByPriority(tasks.filter(t => !t.done)); return Object.keys(groups).map(Number).sort((a, b) => a - b).map(p => `P${p}: ${groups[p].map(t => t.title).join(\', \')}`);',
  ],
  checks: [
    {
      name: 'summarize counts total, done and remaining',
      run: async ({ importTs }) => {
        const { summarize } = await importTs(FILE);
        const { out, mutated } = await untouched(summarize);
        if (mutated) return 'summarize changed its input.';
        const { total, done, remaining } = out ?? {};
        return json({ total, done, remaining }) === json({ total: 5, done: 2, remaining: 3 }) || `Expected total 5, done 2, remaining 3, got ${json(out)}.`;
      },
    },
    {
      name: 'summarize returns a rounded percentage, 0 for no tasks',
      run: async ({ importTs }) => {
        const { summarize } = await importTs(FILE);
        const a = summarize(sample()).percentDone;
        const b = summarize([t(1, 'x', 1, true), t(2, 'y', 1), t(3, 'z', 1)]).percentDone;
        const c = summarize([]).percentDone;
        if (a !== 40) return `2 of 5 done should be 40, got ${a}.`;
        if (b !== 33) return `1 of 3 done should round to 33, got ${b}.`;
        return c === 0 || `An empty list should give 0, got ${c}. Watch out for dividing by zero.`;
      },
    },
    {
      name: 'groupByPriority groups tasks by priority, keeping order',
      run: async ({ importTs }) => {
        const { groupByPriority } = await importTs(FILE);
        const { out, mutated } = await untouched(groupByPriority);
        if (mutated) return 'groupByPriority changed its input.';
        const ids = Object.fromEntries(Object.entries(out ?? {}).map(([k, v]) => [k, v.map(x => x.id)]));
        const expected = { 1: [2, 3], 2: [1, 4], 3: [5] };
        if (json(ids) !== json(expected)) return `Expected ids ${json(expected)}, got ${json(ids)}.`;
        const empty = groupByPriority([]);
        return json(empty) === '{}' || `An empty list should give {}, got ${json(empty)}.`;
      },
    },
    {
      name: 'openByPriority lists open titles per priority, P1 first',
      run: async ({ importTs }) => {
        const { openByPriority } = await importTs(FILE);
        const { out, mutated } = await untouched(openByPriority);
        if (mutated) return 'openByPriority changed its input.';
        const expected = ['P1: C', 'P2: A, D'];
        if (json(out) !== json(expected)) return `Expected ${json(expected)}, got ${json(out)}.`;
        const tens = openByPriority([t(1, 'late', 10), t(2, 'soon', 2)]);
        return json(tens) === json(['P2: soon', 'P10: late']) || `Sort priorities as numbers: expected ["P2: soon","P10: late"], got ${json(tens)}.`;
      },
    },
  ],
  takeaway: `
map, filter, reduce and sort are the same tools you will use on a back end, in SQL (SELECT, WHERE, GROUP BY,
ORDER BY), and in data pipelines. Thinking in "shape in, shape out" steps, each pure and easy to check, is how
you keep data code correct as it grows.
`,
};
