# Error handling and defensive code

## What it is
Error handling is deciding, for each thing that can go wrong, how the program notices it, what it reports, and what it does next. JavaScript has two tools:

- **Exceptions**: `throw` stops the current function and travels up the call stack until a `try/catch` handles it (or the program crashes).
- **Error values**: a function returns its failure as data, for example `{ ok: false, error: 'not a number' }`, and the caller checks it.

Defensive code expects bad input and failing dependencies, checks data where it enters the program (the **boundary**), and makes failures loud and specific.

## Why it matters
The worst bugs are silent: a save that failed but showed "Saved", a crash with the message `undefined`, an error that says "Something went wrong" with no clue where. Good error handling turns these into a clear message for the user and a precise log line for the developer. In production, it is the difference between a five-minute fix and a day of guessing.

## A small example
```ts
class NotFoundError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'NotFoundError';
  }
}

async function loadProfile(id: string) {
  try {
    return await db.find(id);
  } catch (err) {
    // Add context, keep the original as the cause.
    throw new Error(`Could not load profile ${id}`, { cause: err });
  }
}

// Expected failure: return a Result instead of throwing.
type Result<T> = { ok: true; value: T } | { ok: false; error: string };
function parseAge(text: string): Result<number> {
  const n = Number(text);
  return Number.isInteger(n) && n >= 0 ? { ok: true, value: n } : { ok: false, error: `"${text}" is not an age` };
}

try { await save(); } catch {}                 // never: the failure disappears
try { await save(); } catch (err) { showError('Not saved. Try again.'); console.error(err); } // yes
```
The full worked example is in `src/examples/21-error-handling/payments.ts`.

## Key terms
- **Exception / throw / try-catch-finally**: the built-in mechanism; `finally` runs either way (cleanup).
- **Swallowing an error**: catching it and doing nothing, so nobody ever knows it happened.
- **Custom error class**: `class X extends Error` with a `name` and extra fields (status, code) callers can check with `instanceof`.
- **Error cause**: `new Error(message, { cause })` links a high-level error to the low-level one that triggered it.
- **Result type**: a union of success and failure values that TypeScript forces callers to check.
- **Boundary validation**: checking data from files, networks and users once, where it enters, so inner code can trust it.
- **Fail fast vs graceful degradation**: crash early on bugs; keep working with a clear message on expected failures.

## Check your understanding
1. What information do you lose when code does `throw 'failed'` instead of `throw new Error('failed')`?
2. A form field contains "abc" where a number is expected. Exception or Result? Why?
3. Why wrap a low-level error ("ECONNRESET") in a higher-level one ("Could not save order 42") instead of replacing it?
4. Where should `tasks.json` be validated: in every function that uses tasks, or once where it is loaded?

## Further reading
- MDN: Control flow and error handling https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Control_flow_and_error_handling
- MDN: Error: cause https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause
- MDN: Custom error types https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error#custom_error_types
- Alexis King: Parse, don't validate https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/
