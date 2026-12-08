const FILE = 'src/utils/collections.ts';
const json = v => JSON.stringify(v);
const task = id => ({ id, title: `T${id}`, done: false, priority: 2 });

/** Reduces a tree to ids and nesting, e.g. [{ id: 1, children: [...] }], for easy comparison. */
const shape = nodes => nodes.map(n => (n.children?.length ? { id: n.id, children: shape(n.children) } : { id: n.id }));

export default {
  id: 'data-structures',
  title: 'Data structures',
  summary: 'Index tasks in a Map, deduplicate tags with a Set, build undo and redo with two stacks, and turn a flat list into a tree.',
  example: 'src/examples/20-data-structures/library.ts',
  concept: `
A data structure is a way of organising data so that the operations you need are fast and simple.

  - Array: ordered list. Access by position is O(1); finding by value is O(n), a scan.
  - Object / Map: key to value. Lookup by key is O(1) on average. Map allows any key type, keeps insertion
    order and has .size; use it for lookups built at run time.
  - Set: unique values, with O(1) has(). new Set(array) removes duplicates.
  - Stack (last in, first out: push/pop) and queue (first in, first out: push/shift).
  - Linked list: items point to the next; cheap insert in the middle, slow access by position.
  - Tree: each node has children (folders, comments, subtasks). Graph: nodes with any links (dependencies).

Big O describes how the work grows with the input: O(1) stays flat, O(n) grows with it, O(n²) explodes.
`,
  task: `
src/utils/collections.ts has four problems:

1. indexById returns the array, so findTask scans it on every call. Return a Map from id to task, and make
   findTask use it.
2. normalizeTags keeps duplicates. Return each tag once (after trimming and lower-casing), in first-seen order.
3. History has no redo. Use two stacks: push clears the redo stack, undo moves the current state onto redo,
   redo moves it back. canRedo must reflect it.
4. buildTree only returns top-level items. Nest each item under its parentId at any depth, keep the original
   order, and work even when a child comes before its parent in the list.
`,
  hints: [
    'Open src/examples/20-data-structures/library.ts. It shows a Map index, a Set, a two-stack undo for a text editor, and a comment tree built from a flat list.',
    '1: new Map(tasks.map(t => [t.id, t])) and index.get(id). 2: [...new Set(cleaned)]. 3: keep #undo and #redo arrays; in undo(), push this.current onto #redo before replacing it. 4: first create every node in a Map by id (with children: []), then loop again and push each node into its parent\'s children, or into roots.',
    '4: const nodes = new Map(items.map(i => [i.id, { ...i, children: [] }])); const roots = []; for (const i of items) { const node = nodes.get(i.id); const parent = i.parentId === null ? undefined : nodes.get(i.parentId); (parent ? parent.children : roots).push(node); } return roots;',
  ],
  checks: [
    {
      name: 'indexById builds a Map and findTask uses it',
      run: async ({ importTs }) => {
        const { indexById, findTask } = await importTs(FILE);
        const index = indexById([task(4), task(9), task(2)]);
        if (!(index instanceof Map)) return 'indexById should return a Map.';
        if (index.size !== 3 || index.get(9)?.id !== 9) return 'The Map should have one entry per task, keyed by id.';
        if (findTask(index, 2)?.id !== 2) return 'findTask(index, 2) should return task 2.';
        return findTask(index, 7) === undefined || 'findTask should return undefined for a missing id.';
      },
    },
    {
      name: 'normalizeTags removes duplicates in first-seen order',
      run: async ({ importTs }) => {
        const { normalizeTags } = await importTs(FILE);
        const got = normalizeTags([' Home', 'work', 'home', 'WORK ', '', 'urgent']);
        return json(got) === json(['home', 'work', 'urgent']) || `Expected ["home","work","urgent"], got ${json(got)}.`;
      },
    },
    {
      name: 'History supports undo and redo with two stacks',
      run: async ({ importTs }) => {
        const { History } = await importTs(FILE);
        const h = new History('a');
        h.push('b');
        h.push('c');
        if (!h.undo() || h.current !== 'b') return 'After push b, push c, undo: current should be "b".';
        if (!h.canRedo) return 'After an undo, canRedo should be true.';
        if (!h.redo() || h.current !== 'c') return 'redo() should bring back "c".';
        h.undo();
        h.undo();
        if (h.current !== 'a' || h.undo() !== false) return 'Undoing past the start should stop at "a" and return false.';
        h.redo();
        h.push('x');
        if (h.canRedo || h.redo() !== false) return 'Doing something new (push) should clear the redo stack.';
        return h.current === 'x' || 'current should be "x".';
      },
    },
    {
      name: 'buildTree nests items at any depth, in order',
      run: async ({ importTs }) => {
        const { buildTree } = await importTs(FILE);
        const items = [
          { id: 5, title: 'Sub-sub', parentId: 2 }, // child listed before its parent
          { id: 1, title: 'Plan trip', parentId: null },
          { id: 2, title: 'Book hotel', parentId: 1 },
          { id: 3, title: 'Pack', parentId: null },
          { id: 4, title: 'Book train', parentId: 1 },
          { id: 6, title: 'Orphan', parentId: 99 },
        ];
        const got = shape(buildTree(items));
        const expected = [{ id: 1, children: [{ id: 2, children: [{ id: 5 }] }, { id: 4 }] }, { id: 3 }, { id: 6 }];
        if (json(got) !== json(expected)) return `Expected ${json(expected)} (ids only), got ${json(got)}. An item whose parent does not exist counts as top-level.`;
        return buildTree([]).length === 0 || 'An empty list should give an empty tree.';
      },
    },
  ],
  takeaway: `
Choosing the data structure is often the whole solution: a Map turns a slow scan into a lookup, a Set makes
uniqueness automatic, two stacks give you undo and redo, and a tree built in O(n) renders comments or
subtasks at any depth. Databases, browsers and frameworks are built from the same few structures.
`,
};
