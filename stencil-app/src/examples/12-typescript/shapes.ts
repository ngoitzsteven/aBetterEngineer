// Example for lesson 12: TypeScript fundamentals
// Types describe the shape of data so the compiler can catch mistakes before the code runs.

// BASIC TYPES and INFERENCE: TypeScript infers `count` is a number, no annotation needed.
let count = 0;
count += 1;
// count = 'one'; // compile error: string is not assignable to number

// LITERAL UNION: exactly these values and nothing else.
export type Kind = 'circle' | 'square';

// INTERFACE: the shape of an object. `?` = optional, `readonly` = cannot be reassigned.
export interface Shape {
  readonly id: number;
  kind: Kind;
  size: number;
  label?: string; // string | undefined
}

// TYPE ALIAS: can name anything, including unions and function types.
export type AreaFn = (shape: Shape) => number;

export const area: AreaFn = shape =>
  // NARROWING with ===: in each branch TypeScript knows which kind it is.
  shape.kind === 'circle' ? Math.PI * shape.size ** 2 : shape.size ** 2;

// OPTIONAL VALUES: handle undefined before using it.
export const displayName = (shape: Shape): string => shape.label ?? `${shape.kind} #${shape.id}`;

// UNKNOWN vs ANY
// any:     "do not check this". Every mistake with it compiles and fails at run time.
// unknown: "could be anything". You must narrow it before you use it.
export function isKind(value: unknown): value is Kind {
  return value === 'circle' || value === 'square';
}

// A TYPE GUARD: returns a boolean, and `value is Shape` tells the compiler what true means.
export function isShape(value: unknown): value is Shape {
  if (typeof value !== 'object' || value === null) return false; // narrowing with typeof and ===
  const v = value as Record<string, unknown>; // now we may read properties, each still unknown
  return typeof v.id === 'number' && isKind(v.kind) && typeof v.size === 'number';
}

// VALIDATING JSON: JSON.parse returns any. Treat it as unknown and prove its shape.
export function parseShapes(text: string): Shape[] {
  const data: unknown = JSON.parse(text);
  if (!Array.isArray(data)) throw new Error('Expected an array'); // narrowing with Array.isArray
  return data.filter(isShape);
}
// parseShapes('[{"id":1,"kind":"circle","size":2},{"id":"x"}]') -> just the circle

// STRICT NULL CHECKS: find() returns Shape | undefined. Under strict mode,
// `shapes.find(...).size` is a compile error until you handle the undefined case.
export function sizeOf(shapes: Shape[], id: number): number | undefined {
  const shape = shapes.find(s => s.id === id);
  return shape?.size; // optional chaining: undefined if shape is undefined
}
