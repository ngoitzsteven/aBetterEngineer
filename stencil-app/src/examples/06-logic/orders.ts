// Example for lesson 6: Pure functions and business logic
// Business rules live in plain functions like these, NOT inside render().
// They take data in, return data out, and touch nothing else.

export interface Order {
  id: number;
  total: number;
  paid: boolean;
}

// PURE: same input always gives the same output, and `orders` is never changed.
export function unpaidOrders(orders: Order[]): Order[] {
  return orders.filter(order => !order.paid); // filter returns a NEW array
}

// PURE: builds on another pure function. Small functions compose well.
export function unpaidTotal(orders: Order[]): number {
  return unpaidOrders(orders).reduce((sum, order) => sum + order.total, 0);
}

// PURE: a rule with a parameter. Easy to test with any threshold.
export function isBigOrder(order: Order, threshold = 100): boolean {
  return order.total >= threshold;
}

// IMPURE, for contrast. Do not write logic like this:
let processed = 0;
export function markAllPaidImpure(orders: Order[]): Order[] {
  processed += orders.length;                     // changes a global (side effect)
  orders.forEach(order => (order.paid = true));   // mutates the caller's data
  console.log(`processed ${processed}`);          // I/O (side effect)
  return orders;
}

// The pure version of the same idea returns new objects and leaves inputs alone.
export function markAllPaid(orders: Order[]): Order[] {
  return orders.map(order => ({ ...order, paid: true }));
}

// Why this matters: a pure function is tested with one line, no browser needed.
//   unpaidTotal([{ id: 1, total: 10, paid: false }, { id: 2, total: 5, paid: true }])  // 10
