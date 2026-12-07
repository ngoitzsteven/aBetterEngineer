// Example for lesson 7: Data manipulation
// Real apps spend most of their code turning data from one shape into another.
// Every function here is pure: it returns new data and never changes its input.

export interface Sale {
  id: number;
  product: string;
  category: 'fruit' | 'veg' | 'bakery';
  qty: number;
  price: number; // per unit
}

export const sales: Sale[] = [
  { id: 1, product: 'Apple', category: 'fruit', qty: 3, price: 0.5 },
  { id: 2, product: 'Bread', category: 'bakery', qty: 1, price: 2.5 },
  { id: 3, product: 'Carrot', category: 'veg', qty: 6, price: 0.2 },
  { id: 4, product: 'Banana', category: 'fruit', qty: 5, price: 0.3 },
];

// MAP: transform every item. Same length in, same length out.
export const productNames = (list: Sale[]): string[] => list.map(s => s.product);
// ['Apple', 'Bread', 'Carrot', 'Banana']

// FILTER: keep some items. Shorter (or equal) array out.
export const fruitOnly = (list: Sale[]): Sale[] => list.filter(s => s.category === 'fruit');

// REDUCE to a number: aggregate many items into one value.
// The second argument (0) is the starting value of `sum`.
export const revenue = (list: Sale[]): number => list.reduce((sum, s) => sum + s.qty * s.price, 0);
// 1.5 + 2.5 + 1.2 + 1.5 = 6.7

// REDUCE to an object: GROUP items by a key.
export function groupByCategory(list: Sale[]): Record<string, Sale[]> {
  return list.reduce<Record<string, Sale[]>>((groups, sale) => {
    // Build a new group array instead of pushing into a shared one.
    const existing = groups[sale.category] ?? [];
    return { ...groups, [sale.category]: [...existing, sale] };
  }, {});
}
// { fruit: [Apple, Banana], bakery: [Bread], veg: [Carrot] }

// GROUP + AGGREGATE: total quantity per category.
export function qtyByCategory(list: Sale[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const sale of list) {
    // A plain loop is fine too: `totals` is a new local object, so this is still pure.
    totals[sale.category] = (totals[sale.category] ?? 0) + sale.qty;
  }
  return totals;
}
// { fruit: 8, bakery: 1, veg: 6 }

// RESHAPE: pick and rename fields, e.g. for a dropdown or another API.
export const toOptions = (list: Sale[]) => list.map(s => ({ value: s.id, label: `${s.product} (${s.category})` }));

// LOOKUP: array to an object keyed by id, for fast access by id.
export const byId = (list: Sale[]): Record<number, Sale> => Object.fromEntries(list.map(s => [s.id, s]));

// SORT a copy (sort mutates, so copy first) and CHAIN steps together.
export const topSellers = (list: Sale[], n: number): string[] =>
  [...list]
    .sort((a, b) => b.qty - a.qty) // biggest qty first
    .slice(0, n)                   // first n items
    .map(s => s.product);          // just the names
// topSellers(sales, 2) -> ['Carrot', 'Banana']

// PERCENTAGES: guard against dividing by zero, then round for display.
export function percentFruit(list: Sale[]): number {
  if (list.length === 0) return 0;
  return Math.round((fruitOnly(list).length / list.length) * 100);
}
// 50

// IMMUTABLE NESTED UPDATE: change one field deep inside, copying the path to it.
export const repriceProduct = (list: Sale[], id: number, price: number): Sale[] =>
  list.map(s => (s.id === id ? { ...s, price } : s));
