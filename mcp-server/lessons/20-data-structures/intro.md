# Data structures

## What it is
A data structure is a way to organise data in memory so that the operations you need are fast and simple. Each one makes some operations cheap and others expensive, so choosing one is a trade-off:

- **Array**: an ordered list. Getting item `i` is instant; finding an item by value means scanning.
- **Object / Map**: keys to values. Looking up by key is instant on average (a **hash map** underneath).
- **Set**: a collection of unique values with an instant "is it in here?".
- **Stack**: last in, first out (undo history, the call stack). **Queue**: first in, first out (a waiting line, job queues).
- **Linked list**: each item points to the next. Cheap to insert in the middle, slow to reach item `i`.
- **Tree**: items with children (the DOM, folders, nested comments). **Graph**: items with any connections (task dependencies, social networks, routes).

## Why it matters
Most performance problems in everyday code are a scan inside a loop: for each of 1,000 rows, search 1,000 items. Picking a `Map` fixes it. The right structure also makes code simpler: a `Set` makes uniqueness automatic, two stacks make undo and redo a few lines, a tree makes nested rendering natural. Interviews ask about these because they come up everywhere.

## A small example
```ts
const users = [{ id: 7, name: 'Ana' }, { id: 9, name: 'Ben' }];

users.find(u => u.id === 9);               // O(n): scans
const byId = new Map(users.map(u => [u.id, u]));
byId.get(9);                               // O(1): direct lookup

new Set(['a', 'b', 'a']).size;             // 2
[...new Set(['b', 'a', 'b'])];             // ['b', 'a']: unique, in first-seen order

const stack = [1, 2];
stack.push(3); stack.pop();                // 3: last in, first out
const queue = [1, 2];
queue.push(3); queue.shift();              // 1: first in, first out

// A flat list with parentId is how trees are usually stored in a database.
const rows = [{ id: 1, parentId: null }, { id: 2, parentId: 1 }, { id: 3, parentId: 2 }];
// -> [{ id: 1, children: [{ id: 2, children: [{ id: 3, children: [] }] }] }]
```
The full worked example is in `src/examples/20-data-structures/library.ts`.

## Key terms
- **Big O**: how the work grows with input size `n`. O(1) constant, O(log n) halving each step, O(n) linear, O(n²) quadratic.
- **Hash map**: stores values by a hash of their key, giving average O(1) lookups. `Map`, `Set` and plain objects use one.
- **Stack / queue**: `push`/`pop` vs `push`/`shift` (or a real queue for large volumes).
- **Tree, root, leaf, depth**: a hierarchy, its top node, nodes with no children, and how far down a node is.
- **Graph, node, edge, adjacency list**: items, the connections between them, and a map from each node to its neighbours.
- **Recursion**: a function that calls itself, the natural way to walk a tree of unknown depth.

## Check your understanding
1. You render 500 orders and look up each order's customer in an array of 2,000 customers. Roughly how many comparisons is that, and how does a `Map` change it?
2. Why does `new Map()` suit run-time lookups better than a plain object?
3. Why should a new edit clear the redo stack?
4. Why does building a tree from a flat list need two passes if a child can appear before its parent?

## Further reading
- MDN: Map https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map
- MDN: Set https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set
- VisuAlgo: visualising data structures and algorithms https://visualgo.net/en
- Big-O Cheat Sheet https://www.bigocheatsheet.com/
