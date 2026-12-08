const FILE = 'src/utils/pipeline.ts';
const json = v => JSON.stringify(v);
const task = (id, priority, done = false, tags = []) => ({ id, title: `T${id}`, done, priority, tags });

/** Freezes an object and everything inside it, so any mutation throws in strict mode. */
function deepFreeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

export default {
  id: 'functional',
  title: 'Functional programming techniques',
  summary: 'Replace loops and counters with reduce, update nested data immutably, build a pipe() pipeline, and push side effects to the edges.',
  example: 'src/examples/19-functional/playlist-pipeline.ts',
  concept: `
Functional programming builds programs from small pure functions and combines them.

  - Higher-order functions take or return functions: map, filter, reduce, and your own.
  - reduce can compute several results in one pass, returning a NEW accumulator each step.
  - Immutability goes all the way down: to change task.tags you copy the array, the task, and the list.
    Object.freeze and readonly make accidental mutation fail loudly.
  - Composition: pipe(f, g, h)(x) runs f, then g, then h. Each step is easy to test alone.
  - Currying: paginate(page, size) returns a function of the list, so it fits in a pipeline.
  - Pure core, impure edges: pass Date.now and Math.random in as dependencies instead of calling them inside,
    so the core is predictable and testable.
`,
  task: `
src/utils/pipeline.ts has four problems:

1. summarizeTasks uses nested loops and mutable counters, and counts DONE tasks in openByPriority.
   Rewrite it with a single reduce (no for loops) and count only open tasks.
2. addTag pushes into the original task's tags. Return new data: a new array, a new task, a new tags array.
3. pipe and paginate throw "not implemented". pipe(f, g, h)(x) must equal h(g(f(x))). paginate(page, size)
   returns a function that slices out that page (pages start at 1). visiblePage then works on its own.
4. createTask calls Date.now() and Math.random() inside, so it cannot be tested. Make it take a second
   argument deps: { now, makeId } and use those. realDeps is already there for the app to pass in.
`,
  hints: [
    'Open src/examples/19-functional/playlist-pipeline.ts. It has a one-pass reduce, a nested immutable update, pipe() and curried steps, and a function with injected dependencies.',
    '1: tasks.reduce((acc, t) => ({ total: acc.total + 1, done: ..., openByPriority: t.done ? acc.openByPriority : { ...acc.openByPriority, [t.priority]: ... } }), { total: 0, done: 0, openByPriority: {} }). 2: tasks.map(t => t.id === id ? { ...t, tags: [...t.tags, tag] } : t). 3: pipe returns value => fns.reduce((acc, fn) => fn(acc), value). 4: createTask(title, deps) and deps.now(), deps.makeId().',
    '3: export const paginate = (page: number, size: number) => (tasks: readonly Task[]): Task[] => tasks.slice((page - 1) * size, page * size);  4: return { id: deps.makeId(), title: title.trim(), done: false, createdAt: deps.now() };',
  ],
  checks: [
    {
      name: 'summarizeTasks uses reduce and counts only open tasks per priority',
      run: async ({ src, importTs }) => {
        const { summarizeTasks } = await importTs(FILE);
        const out = summarizeTasks(deepFreeze([task(1, 1), task(2, 1, true), task(3, 3), task(4, 1), task(5, 7)]));
        const expected = { total: 5, done: 1, openByPriority: { 1: 2, 3: 1, 7: 1 } };
        if (json(out) !== json(expected)) return `Expected ${json(expected)}, got ${json(out)}.`;
        const empty = summarizeTasks([]);
        if (json(empty) !== json({ total: 0, done: 0, openByPriority: {} })) return `An empty list should give zeros and {}, got ${json(empty)}.`;
        const code = await src(FILE);
        const body = code.slice(code.indexOf('function summarizeTasks'), code.indexOf('function addTag'));
        if (/\bfor\s*\(|\bwhile\s*\(/.test(body)) return 'summarizeTasks still uses a loop. Express it with reduce.';
        return /\.reduce\s*[<(]/.test(body) || 'summarizeTasks should use reduce.';
      },
    },
    {
      name: 'addTag returns new data and changes nothing',
      run: async ({ importTs }) => {
        const { addTag } = await importTs(FILE);
        const input = deepFreeze([task(1, 1, false, ['home']), task(2, 2, false, [])]);
        let out;
        try { out = addTag(input, 1, 'urgent'); } catch (err) { return `addTag threw "${err.message}" on frozen data: it is mutating its input.`; }
        if (out === input) return 'addTag returned the same array. Return a new one.';
        if (json(out[0].tags) !== '["home","urgent"]') return `The task's tags should be ["home","urgent"], got ${json(out[0].tags)}.`;
        if (out[1] !== input[1]) return 'Tasks that did not change can be reused as they are (same object).';
        const again = addTag(out, 1, 'urgent');
        return json(again[0].tags) === '["home","urgent"]' || 'Adding a tag the task already has should not duplicate it.';
      },
    },
    {
      name: 'pipe composes left to right and visiblePage paginates',
      run: async ({ importTs }) => {
        const { pipe, paginate, visiblePage } = await importTs(FILE);
        const f = pipe(x => x + 1, x => x * 10, x => x - 3);
        if (f(2) !== 27) return `pipe(x => x + 1, x => x * 10, x => x - 3)(2) should be 27, got ${f(2)}.`;
        if (pipe()(5) !== 5) return 'pipe() with no functions should return its input.';
        const list = [1, 2, 3, 4, 5].map(i => task(i, 2));
        if (json(paginate(2, 2)(list).map(t => t.id)) !== '[3,4]') return 'paginate(2, 2) should return the 3rd and 4th items.';
        const tasks = [task(1, 3), task(2, 1, true), task(3, 1), task(4, 2), task(5, 1)];
        const pages = [1, 2].map(p => visiblePage(p, 2)(tasks).map(t => t.id));
        return json(pages) === '[[3,5],[4,1]]' || `visiblePage pages 1 and 2 should be [[3,5],[4,1]], got ${json(pages)}.`;
      },
    },
    {
      name: 'createTask is pure: time and id are injected',
      run: async ({ importTs }) => {
        const { createTask } = await importTs(FILE);
        const deps = { now: () => 1700000000000, makeId: () => 'abc123' };
        const a = createTask('  Write tests ', deps);
        const b = createTask('  Write tests ', deps);
        const expected = { id: 'abc123', title: 'Write tests', done: false, createdAt: 1700000000000 };
        if (json(a) !== json(expected)) return `With fixed deps expected ${json(expected)}, got ${json(a)}. Use deps.now() and deps.makeId().`;
        return json(a) === json(b) || 'Two calls with the same input and deps should give the same result.';
      },
    },
  ],
  takeaway: `
Pure functions, immutable updates and pipelines make code predictable: every step can be tested with plain
values, and nothing changes behind your back. Pushing time, randomness, network and storage to the edges is
the same idea that makes back-end services testable. You do not need a functional language to use any of it.
`,
};
