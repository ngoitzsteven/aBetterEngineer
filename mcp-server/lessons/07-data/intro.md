# Data manipulation

## What it is
Data manipulation is turning data from the shape you have into the shape you need: a list of orders into a total, a flat list into groups, API records into dropdown options, a list into a lookup table by id.

JavaScript arrays have a small set of methods that cover almost all of it. Each takes a function that describes what to do with one item.

## Why it matters
Every screen shows data that was filtered, sorted, counted or reshaped first. Back ends do the same work in code and in SQL. Doing it with pure, chained steps keeps it readable and testable, and avoids the classic bugs: mutating shared data, dividing by zero, sorting numbers as strings.

## A small example
```ts
const sales = [
  { product: 'Apple', category: 'fruit', qty: 3 },
  { product: 'Bread', category: 'bakery', qty: 1 },
  { product: 'Banana', category: 'fruit', qty: 5 },
];

sales.map(s => s.product);                       // ['Apple', 'Bread', 'Banana']
sales.filter(s => s.category === 'fruit');       // Apple and Banana
sales.reduce((sum, s) => sum + s.qty, 0);        // 9

// Group with reduce: start from {} and add each item to its group.
sales.reduce((groups, s) => ({
  ...groups,
  [s.category]: [...(groups[s.category] ?? []), s.product],
}), {});
// { fruit: ['Apple', 'Banana'], bakery: ['Bread'] }

// Chain: biggest sellers' names. Copy before sort, because sort mutates.
[...sales].sort((a, b) => b.qty - a.qty).slice(0, 2).map(s => s.product);
// ['Banana', 'Apple']
```
The full worked example is in `src/examples/07-data/sales.ts`.

## Key terms
- **map / filter / reduce**: transform each item / keep some items / combine all items into one value.
- **Accumulator**: the running value in `reduce` (`sum`, `groups`), starting from the second argument.
- **Group by**: split a list into buckets by a key. In JavaScript, usually a `reduce` into an object.
- **Aggregate**: compute one value from many: count, sum, average, percentage.
- **Object.keys / Object.entries**: turn an object back into an array. Keys are always strings, so convert with `Number` before sorting numerically.

## Check your understanding
1. What does `reduce` return if you pass it an empty array and a starting value of `0`?
2. Why does `['10', '9', '2'].sort()` give `['10', '2', '9']`?
3. How would you compute a percentage safely when the list might be empty?

## Further reading
- MDN: Array.prototype.reduce() https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce
- MDN: Object.entries() https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/entries
