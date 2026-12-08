// Example for lesson 23: Front-end testing with Vitest
// Run: npm test (all tests once) or npx vitest (watch mode, re-runs on save).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { addItem, cartTotal, isHappyHour, loadCart, type Item } from './cart';

// A tiny factory keeps tests short and focused on what matters in each one.
const item = (sku: string, priceCents: number, qty = 1): Item => ({ sku, priceCents, qty });

describe('cartTotal', () => {
  // ARRANGE, ACT, ASSERT
  it('adds price times quantity for every line', () => {
    const items = [item('apple', 50, 3), item('bread', 250)]; // arrange
    const total = cartTotal(items);                            // act
    expect(total).toBe(400);                                   // assert an EXACT value
  });

  // EDGE CASE: the empty input.
  it('is 0 for an empty cart', () => {
    expect(cartTotal([])).toBe(0);
  });
});

describe('addItem', () => {
  it('increases the quantity of an existing line', () => {
    expect(addItem([item('apple', 50, 2)], 'apple', 50)).toEqual([item('apple', 50, 3)]);
  });

  it('adds a new line with quantity 1', () => {
    expect(addItem([], 'pear', 80)).toEqual([item('pear', 80, 1)]);
  });

  // BEHAVIOUR THE CALLER RELIES ON: the input is not changed.
  it('does not mutate the cart it was given', () => {
    const cart = [item('apple', 50, 2)];
    const copy = structuredClone(cart);
    addItem(cart, 'apple', 50);
    expect(cart).toEqual(copy);
  });
});

// WHY NOT SNAPSHOTS HERE: expect(cartTotal(items)).toMatchSnapshot() records whatever the code returns the
// first time, right or wrong, and later only tells you that it CHANGED. Snapshots suit large, stable output
// (like generated markup) that a person reviews; exact assertions suit logic.

describe('isHappyHour', () => {
  // FAKE TIME: the result depends on the clock, so we set the clock.
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is true at 6 PM local time', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 4, 1, 18, 0)); // months count from 0: this is May 1, 6:00 PM local
    expect(isHappyHour()).toBe(true);
  });

  it('is false one minute before', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 4, 1, 17, 59)); // test the BOUNDARY from both sides
    expect(isHappyHour()).toBe(false);
  });
});

describe('loadCart', () => {
  // MOCK THE NETWORK: no server needed, and we can simulate failures.
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the items from the server', async () => {
    const fakeFetch = vi.fn(async () => new Response(JSON.stringify([item('apple', 50)]), { status: 200 }));
    vi.stubGlobal('fetch', fakeFetch);

    await expect(loadCart('/api/cart')).resolves.toEqual([item('apple', 50)]);
    expect(fakeFetch).toHaveBeenCalledWith('/api/cart'); // and it asked the right URL
  });

  it('throws a useful error for a failed response', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 503 })));
    await expect(loadCart('/api/cart')).rejects.toThrow('503');
  });
});
