# Object-oriented programming

## What it is
Object-oriented programming (OOP) organises code around objects: bundles of data (fields) and the behaviour that works on that data (methods). A **class** is the blueprint; `new` creates an **instance**.

The ideas that matter most in practice:
- **Encapsulation**: an object hides its internal state and only lets you change it through its methods.
- **Interfaces and polymorphism**: code depends on what an object can do, so different objects with the same methods can be used interchangeably.
- **Inheritance vs composition**: reusing code by extending a parent class, or by combining small parts.

## Why it matters
Most frameworks, back-end code and libraries you will read use classes: Stencil components are classes, so are Node streams, errors and many service layers. Good OOP keeps the parts of a system loosely connected, so you can swap a database, add a payment provider or fake a service in a test without rewriting everything that uses it. Bad OOP (leaky state, deep hierarchies) does the opposite.

## A small example
```ts
interface Logger {
  log(message: string): void;
}

class ConsoleLogger implements Logger {
  log(message: string) { console.log(message); }
}

class Counter {
  #count = 0;                                 // private, even at run time
  constructor(private readonly logger: Logger) {}

  increment() {
    this.#count++;
    this.logger.log(`count is ${this.#count}`);
  }

  get value() { return this.#count; }         // read-only from outside
}

const counter = new Counter(new ConsoleLogger());
counter.increment();                          // count is 1
counter.value;                                // 1
counter.value = 5;                            // compile error: no setter
// In a test: new Counter({ log: () => {} }) works, because it matches the interface.
```
The full worked example is in `src/examples/18-oop/notifications.ts`.

## Key terms
- **Class, instance, constructor**: blueprint, one object made from it, and the function that sets it up.
- **Access modifiers**: `public` (default), `private`, `protected` (subclasses too), `readonly`. These are TypeScript-only; `#field` is JavaScript's run-time private.
- **Getter / setter**: methods that look like a property (`get size()`, `set size(v)`).
- **Interface**: a named list of methods and properties a type must have.
- **Polymorphism**: one piece of code working with many types through a shared interface.
- **Liskov substitution principle**: anywhere the parent is used, a subclass must work too, keeping the parent's promises.
- **Composition over inheritance**: build behaviour from parts an object has, rather than from a chain of parents it is.
- **Dependency injection**: passing an object its collaborators (like a storage or logger) instead of creating them inside.

## Check your understanding
1. Why does returning `this.items` from a method break encapsulation even if `items` is private?
2. What does `private` in TypeScript protect against, and what does it not?
3. A `Square extends Rectangle` overrides `setWidth` to also change the height. Which code written for `Rectangle` breaks?
4. When is a plain function better than a class?

## Further reading
- MDN: Classes https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes
- MDN: Private properties https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Private_properties
- TypeScript Handbook: Classes https://www.typescriptlang.org/docs/handbook/2/classes.html
- Refactoring Guru: Design patterns (many show composition) https://refactoring.guru/design-patterns
