const API = 'src/services/api.ts';
const BOARD = 'src/components/task-board/task-board.tsx';

/** Replaces global fetch for one call so checks never touch the network. */
async function withFakeFetch(response, fn) {
  const real = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (...args) => {
    calls.push(args);
    return response;
  };
  try {
    return await fn(calls);
  } finally {
    globalThis.fetch = real;
  }
}

const fakeResponse = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
  text: async () => JSON.stringify(body),
});

export default {
  id: 'async',
  title: 'Async data and error handling',
  summary: 'Load data with fetch and async/await, and handle loading and failure states.',
  example: 'src/examples/09-async/weather-widget.tsx',
  concept: `
Front ends talk to back ends over HTTP. In the browser that is fetch(), which returns a Promise. async/await lets
you write that asynchronous code top to bottom:

  const response = await fetch(url);
  const data = await response.json();

Two traps catch everyone:
1. fetch only rejects on NETWORK failure. A 404 or 500 still resolves. You must check response.ok (status
   200 to 299) yourself and throw if it is false.
2. Every request has three outcomes the UI must show: loading, success, and error. If you forget the error path
   the user stares at "Loading..." forever, or at a blank screen.

try / catch / finally maps neatly onto those states: try the request, catch shows the error, finally ends
loading whatever happened.
`,
  task: `
The board shows no tasks: loadTasks in src/services/api.ts was never written.

1. Implement loadTasks(url): fetch the url, throw an Error that includes the status code when response.ok is
   false, otherwise return the parsed JSON.
2. In src/components/task-board/task-board.tsx, make componentWillLoad handle failure: on error, store the
   message in this.error; loading must end in both cases.
3. Try the failure path: temporarily change the url to '/assets/missing.json' and check the page.
`,
  hints: [
    'Use await fetch(url), then check response.ok before reading the body. The board already renders this.error when it is set.',
    'In loadTasks: if (!response.ok) throw new Error(`Failed to load tasks: ${response.status}`); return response.json();  In componentWillLoad: wrap the call in try / catch / finally.',
    'componentWillLoad: try { this.tasks = await loadTasks(); } catch (err) { this.error = (err as Error).message; } finally { this.loading = false; }',
  ],
  checks: [
    {
      name: 'loadTasks fetches the given url and returns the JSON',
      run: async ({ importTs }) => {
        const { loadTasks } = await importTs(API);
        const data = [{ id: 7, title: 'from server', done: false, priority: 1 }];
        return withFakeFetch(fakeResponse(200, data), async calls => {
          const out = await loadTasks('/api/tasks');
          if (calls.length !== 1) return `Expected fetch to be called once, it was called ${calls.length} times.`;
          if (calls[0][0] !== '/api/tasks') return `Expected fetch('/api/tasks'), got fetch(${JSON.stringify(calls[0][0])}).`;
          return JSON.stringify(out) === JSON.stringify(data) || 'loadTasks should return the parsed JSON body.';
        });
      },
    },
    {
      name: 'loadTasks uses /assets/tasks.json by default',
      run: async ({ importTs }) => {
        const { loadTasks } = await importTs(API);
        return withFakeFetch(fakeResponse(200, []), async calls => {
          await loadTasks();
          return calls[0]?.[0] === '/assets/tasks.json' || 'Keep the default url parameter: /assets/tasks.json.';
        });
      },
    },
    {
      name: 'loadTasks throws on an HTTP error status',
      run: async ({ importTs }) => {
        const { loadTasks } = await importTs(API);
        return withFakeFetch(fakeResponse(500, { message: 'boom' }), async () => {
          try {
            await loadTasks('/api/tasks');
          } catch (err) {
            if (!(err instanceof Error)) return 'Throw an Error object, not a string or plain value.';
            return /500/.test(err.message) || 'Include the status code (500) in the error message.';
          }
          return 'loadTasks resolved for a 500 response. Check response.ok and throw.';
        });
      },
    },
    {
      name: 'The board handles errors and always stops loading',
      run: async ({ method }) => {
        const body = await method(BOARD, 'componentWillLoad');
        if (!/\bcatch\b/.test(body)) return 'componentWillLoad needs a try / catch around loadTasks().';
        if (!/this\.error\s*=/.test(body)) return 'Store the error message in this.error inside catch.';
        const finallyStops = /finally\s*\{[^}]*this\.loading\s*=\s*false/.test(body);
        const bothStop = (body.match(/this\.loading\s*=\s*false/g) || []).length >= 2;
        return finallyStops || bothStop || 'Set this.loading = false on both success and failure (finally is the easy way).';
      },
    },
  ],
  takeaway: `
Every network call can fail, and users notice how you handle it. Checking status codes, surfacing errors, and
designing loading and error states are the front-end half of an API contract. You will build the other half,
the server that returns those status codes, in the back-end lessons.
`,
};
