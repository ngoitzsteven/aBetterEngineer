# TypeScript fundamentals

## What it is
TypeScript is JavaScript with types. You describe the shape of your data (this is a number, this object has a `title` string, this function takes a `Task` and returns a `boolean`) and the compiler checks every use of it before the code runs. The types are then erased: the browser and Node only ever run plain JavaScript.

This project is written in TypeScript (`.ts` and `.tsx` files), so you have been reading types since lesson 1.

## Why it matters
Typos in property names, passing the wrong argument, forgetting that a value can be `undefined`: TypeScript catches these as you type, instead of a user finding them later. Types also document the code: a function signature tells you what it needs and what it gives back.

The catch: types only describe what the compiler can see. JSON from an API, a file, or localStorage can be anything at run time, so the edges of your program still need real checks.

## A small example
```ts
type Status = 'todo' | 'doing' | 'done';         // literal union

interface Card {
  readonly id: number;
  title: string;
  status: Status;
  dueDate?: string;                               // optional: string | undefined
}

function move(card: Card, status: Status): Card {
  return { ...card, status };
}
move(card, 'finished');                           // compile error: not a Status

function isCard(value: unknown): value is Card {  // a type guard
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'number' && typeof v.title === 'string';
}

const data: unknown = JSON.parse(text);
if (Array.isArray(data)) {
  const cards = data.filter(isCard);              // Card[]
}

const first = cards.find(c => c.id === 1);        // Card | undefined
first.title;                                      // strict mode error: possibly undefined
first?.title;                                     // OK
```
The full worked example is in `src/examples/12-typescript/shapes.ts`.

## Key terms
- **Type inference**: TypeScript works out types from values, so you only annotate where it helps.
- **interface / type**: both name a shape. `interface` is for objects and can be extended; `type` can also name unions and function types.
- **Literal union**: a type that allows only listed values, like `1 | 2 | 3`.
- **Narrowing**: using `typeof`, `in`, `Array.isArray`, `===` or truthiness so the compiler knows a more precise type inside a branch.
- **Type guard**: a function returning `value is T`.
- **any vs unknown**: `any` turns checking off. `unknown` keeps it on and forces you to narrow first.
- **strict mode**: a group of compiler options; `strictNullChecks` is the most important, making `null` and `undefined` explicit.

## Check your understanding
1. Why is `unknown` safer than `any` for the result of `JSON.parse`?
2. What does `value is Task` add compared to a plain `boolean` return type?
3. With `strictNullChecks` on, why does `list.find(...).title` fail to compile?
4. Can TypeScript stop a server from sending you a task with `priority: "high"`? What does?

## Further reading
- TypeScript Handbook: Everyday Types https://www.typescriptlang.org/docs/handbook/2/everyday-types.html
- TypeScript Handbook: Narrowing https://www.typescriptlang.org/docs/handbook/2/narrowing.html
- TypeScript: strict option https://www.typescriptlang.org/tsconfig/#strict
