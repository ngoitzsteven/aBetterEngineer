const FILE = 'src/utils/errors.ts';
const json = v => JSON.stringify(v);
const task = id => ({ id, title: `T${id}`, done: false, priority: 2 });

/** Runs fn and returns what it threw, or undefined. Works for sync and async functions. */
async function thrown(fn) {
  try {
    await fn();
  } catch (err) {
    return { err };
  }
  return undefined;
}

export default {
  id: 'error-handling',
  title: 'Error handling and defensive code',
  summary: 'Stop swallowing errors, throw a custom ApiError with status and cause, return Results for expected failures, and validate input at the boundary.',
  example: 'src/examples/21-error-handling/payments.ts',
  concept: `
Errors will happen: networks fail, files are malformed, users type nonsense. Good code makes failures visible,
specific and recoverable.

  - Never swallow errors. An empty catch {} turns a failure into silent wrong behaviour.
  - Throw Error objects, never strings: only Errors have a stack trace and work with instanceof.
  - Custom error classes (class ApiError extends Error) carry details like an HTTP status.
  - Wrap with context: new Error('Could not save tasks', { cause: err }) keeps the original error.
  - Exceptions are for the unexpected. For expected failures (bad user input), return a value instead:
    a Result type { ok: true, value } | { ok: false, error } that the compiler makes callers check.
  - Validate at the boundary (files, APIs, forms) once, then trust the data inside.
  - Fail fast on programmer mistakes; degrade gracefully (show a message, keep working) for user-facing failures.
`,
  task: `
src/utils/errors.ts has four problems:

1. saveAll has an empty catch {}, so a failed save looks like a success. Let the failure reach the caller:
   throw a new Error whose message says what failed and which keeps the original error as its cause.
2. fetchJson throws the STRING "Request failed". Add and export class ApiError extends Error with a readonly
   status, name "ApiError", and support for cause. Throw it with the HTTP status for a non-ok response, and
   with status 0 and the original error as cause when fetch itself rejects (network error).
3. parsePriority throws on bad input, but bad input is expected. Return { ok: false, error } with a message
   that quotes the input instead.
4. loadTasksFile trusts tasks.json. Return an error Result (never throw) for invalid JSON (say "not valid JSON"),
   for a non-array, and for the first invalid task (say "index N").
`,
  hints: [
    'Open src/examples/21-error-handling/payments.ts. It has a custom error class with a cause, a wrapped error, a Result type, and a validated boundary.',
    '1: catch (err) { throw new Error(`Could not save ${tasks.length} tasks`, { cause: err }); }  2: class ApiError extends Error { constructor(message: string, public readonly status: number, options?: { cause?: unknown }) { super(message, options); this.name = \'ApiError\'; } } and wrap the fetch call in try/catch. 3: return { ok: false, error: `Unknown priority "${text}"` }. 4: try/catch around JSON.parse, Array.isArray, then loop with data.entries() to check each task.',
    '4: for (const [i, item] of data.entries()) { if (typeof item !== \'object\' || item === null || typeof item.id !== \'number\' || ...) return { ok: false, error: `Task at index ${i} is invalid` }; } return { ok: true, value: data };',
  ],
  checks: [
    {
      name: 'saveAll surfaces a failed save with context and cause',
      run: async ({ importTs }) => {
        const { saveAll } = await importTs(FILE);
        const original = new Error('QuotaExceededError');
        const out = await thrown(() => saveAll({ save: () => { throw original; } }, [task(1), task(2)]));
        if (!out) return 'saveAll returned normally even though save() threw. The error was swallowed.';
        if (!(out.err instanceof Error)) return 'saveAll should throw an Error object.';
        if (out.err === original) return 'Wrap the error with context ("Could not save ...") instead of rethrowing it as is.';
        if (!/save/i.test(out.err.message)) return `The message should say that saving failed, got "${out.err.message}".`;
        if (out.err.cause !== original) return 'Keep the original error as the cause: new Error(message, { cause: err }).';
        return (await thrown(() => saveAll({ save: () => {} }, []))) === undefined || 'saveAll should not throw when saving works.';
      },
    },
    {
      name: 'fetchJson throws ApiError with status and cause',
      run: async ({ importTs }) => {
        const { fetchJson, ApiError } = await importTs(FILE);
        if (typeof ApiError !== 'function') return 'Export a class ApiError.';
        const notFound = async () => ({ ok: false, status: 404, json: async () => ({}) });
        const a = await thrown(() => fetchJson('/tasks', notFound));
        if (!a) return 'fetchJson should throw for a 404.';
        if (typeof a.err === 'string') return 'fetchJson threw a string. Throw an ApiError object.';
        if (!(a.err instanceof ApiError) || !(a.err instanceof Error)) return 'The error should be an instance of ApiError (and so of Error).';
        if (a.err.status !== 404 || a.err.name !== 'ApiError') return `Expected status 404 and name "ApiError", got status ${a.err.status} and name "${a.err.name}".`;
        const offline = new TypeError('fetch failed');
        const b = await thrown(() => fetchJson('/tasks', async () => { throw offline; }));
        if (!(b?.err instanceof ApiError)) return 'A network failure should also become an ApiError.';
        if (b.err.status !== 0 || b.err.cause !== offline) return 'For a network failure use status 0 and keep the original error as cause.';
        const okRes = await fetchJson('/tasks', async () => ({ ok: true, status: 200, json: async () => [1] }));
        return json(okRes) === '[1]' || 'fetchJson should still return the parsed JSON for an ok response.';
      },
    },
    {
      name: 'parsePriority returns a Result instead of throwing',
      run: async ({ importTs }) => {
        const { parsePriority } = await importTs(FILE);
        for (const [text, value] of [['P1', 1], ['p2', 2], [' 3 ', 3]]) {
          const r = parsePriority(text);
          if (json(r) !== json({ ok: true, value })) return `parsePriority(${json(text)}) should be { ok: true, value: ${value} }, got ${json(r)}.`;
        }
        const out = await thrown(() => parsePriority('high'));
        if (out) return `parsePriority("high") threw "${out.err?.message ?? out.err}". Return { ok: false, error } instead.`;
        const r = parsePriority('high');
        if (r?.ok !== false || typeof r.error !== 'string') return `Expected { ok: false, error: "..." }, got ${json(r)}.`;
        return r.error.includes('high') || 'The error message should quote the bad input so the user knows what to fix.';
      },
    },
    {
      name: 'loadTasksFile validates tasks.json at the boundary',
      run: async ({ importTs }) => {
        const { loadTasksFile } = await importTs(FILE);
        const cases = [
          ['{oops', /valid JSON/i],
          ['{"tasks": []}', /array/i],
          [json([task(1), task(2), { id: 3, title: 'x' }]), /index 2/],
          [json([task(1), null]), /index 1/],
        ];
        for (const [text, pattern] of cases) {
          const out = await thrown(() => loadTasksFile(text));
          if (out) return `loadTasksFile(${json(text)}) threw "${out.err?.message}". Return an error Result instead.`;
          const r = loadTasksFile(text);
          if (r?.ok !== false) return `loadTasksFile(${json(text)}) should fail, got ${json(r)}.`;
          if (!pattern.test(r.error)) return `For ${json(text)} the error should match ${pattern}, got "${r.error}".`;
        }
        const good = loadTasksFile(json([task(1), task(2)]));
        return (good.ok && good.value.length === 2) || `Valid tasks should give { ok: true, value: [...] }, got ${json(good)}.`;
      },
    },
  ],
  takeaway: `
Errors are part of the design, not an afterthought. Surface failures with context and a cause, use error
classes that carry the details callers need, return Results for failures you expect, and validate data where
it enters the program. The back-end lessons build on exactly this: status codes, validation and logging.
`,
};
