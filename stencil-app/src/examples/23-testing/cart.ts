// Example for lesson 23: the code under test in cart.test.ts.

export interface Item {
  sku: string;
  priceCents: number;
  qty: number;
}

export const cartTotal = (items: readonly Item[]): number => items.reduce((sum, i) => sum + i.priceCents * i.qty, 0);

/** Adds one of `sku`, or a new line with qty 1. Returns a new array. */
export function addItem(items: readonly Item[], sku: string, priceCents: number): Item[] {
  return items.some(i => i.sku === sku)
    ? items.map(i => (i.sku === sku ? { ...i, qty: i.qty + 1 } : i))
    : [...items, { sku, priceCents, qty: 1 }];
}

/** True between 6 PM and midnight local time, when the evening discount applies. Reads the clock. */
export const isHappyHour = (): boolean => new Date().getHours() >= 18;

/** Loads the saved cart from the server. */
export async function loadCart(url: string): Promise<Item[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load cart: ${res.status}`);
  return res.json();
}
