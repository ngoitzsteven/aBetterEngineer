import { withApi } from '../../src/api-runner.js';

const json = v => JSON.stringify(v);

export default {
  id: 'node-api',
  title: 'Build an API with Node.js',
  summary: 'Add a route, answer POST with 201 and a Location, reject bad JSON with a 400, and catch errors so one bad request cannot crash the server.',
  example: 'src/examples/27-node-api/anatomy.md',
  concept: `
A Node.js API is one function that receives every request and writes a response:
http.createServer((req, res) => { ... }). Everything else is structure around it:

  - Routing: match the method and path (GET /tasks/:id) to a handler, and pull out params like :id.
  - Reading the body: it arrives as a stream of chunks. Collect them, then JSON.parse. Parsing can throw.
  - Validation: never trust input. Check types and limits, and answer 400 with details when it is wrong.
  - Responses: set the status, Content-Type and any headers (Location for a created resource), then the body.
  - Error-handling middleware: one try/catch around every handler that turns known errors (HttpError with a
    status) into their response and anything else into a 500. An uncaught exception in Node kills the whole
    process, and every user with it.
  - Configuration from environment variables (PORT, DB_FILE), so the same code runs on your laptop and on a server.
`,
  task: `
Open api/src/app.js and api/src/http.js (run the API with: cd api, then npm start; npm test runs its tests).

1. GET /tasks/:id is missing. Add it: 200 with the task, or 404 (throw new HttpError(404, ...)) if there is no such task.
2. POST /tasks answers 200 with no body. A client needs the new task's id. Answer 201 Created with the task as JSON
   and a Location header pointing at it (/tasks/<id>).
3. Error handling: the main handler has try { ... } finally { // TODO }. Any thrown error escapes, and Node crashes.
   Replace it with a catch that sends HttpErrors with their status (sendError(res, err.status, err.message, err.details)),
   StoreErrors with the status for their kind (STORE_ERROR_STATUS at the bottom of the file), and everything else as a
   500 "Internal server error", logging the real error with console.error.
4. readJson in http.js calls JSON.parse with no protection. Malformed JSON should become a 400
   "Request body is not valid JSON", not a 500 and not a crash.
`,
  hints: [
    'Open src/examples/27-node-api/anatomy.md. It walks through a request in this exact API: router, handler, body, validation and the error catch.',
    '1: router.add(\'GET\', \'/tasks/:id\', ({ res, params }) => { const task = store.get(parseId(params.id)); ... }). 2: const task = store.create(input); then sendJson takes (res, status, body, headers). 4: wrap JSON.parse in try/catch and throw an HttpError(400, ...).',
    '3: } catch (err) { if (err instanceof HttpError) return sendError(res, err.status, err.message, err.details); if (err instanceof StoreError) return sendError(res, STORE_ERROR_STATUS[err.kind] ?? 500, err.message); console.error(err); sendError(res, 500, \'Internal server error\'); }',
  ],
  checks: [
    {
      name: 'GET /tasks/:id returns one task or 404',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          const created = await api.request('POST', '/tasks', { body: { title: 'Find me' } });
          const id = created.json?.id ?? 1;
          const found = await api.request('GET', `/tasks/${id}`);
          if (found.status !== 200) return `GET /tasks/${id} should be 200, got ${found.status || found.error}.`;
          if (found.json?.title !== 'Find me') return `GET /tasks/${id} should return that task as JSON, got ${found.text}.`;
          const missing = await api.request('GET', '/tasks/9999');
          if (missing.status !== 404) return `GET /tasks/9999 should be 404, got ${missing.status || missing.error}.`;
          return typeof missing.json?.error?.message === 'string' || `The 404 should be JSON { "error": { "message": ... } }, got ${missing.text}.`;
        }),
    },
    {
      name: 'POST /tasks answers 201 with the task and a Location',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          const res = await api.request('POST', '/tasks', { body: { title: 'New one', priority: 1 } });
          if (res.status !== 201) return `POST /tasks should answer 201 Created, got ${res.status || res.error}.`;
          const task = res.json;
          if (!task || typeof task.id !== 'number' || task.title !== 'New one') return `The response body should be the created task as JSON, got ${json(res.text)}.`;
          const location = res.headers.get('location');
          return location === `/tasks/${task.id}` || `Send a Location header with the new task's path (/tasks/${task.id}). Got ${json(location)}.`;
        }),
    },
    {
      name: 'Malformed JSON gets a 400',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          const bad = await api.request('POST', '/tasks', { raw: '{"title": "oops"', headers: { 'Content-Type': 'application/json' } });
          if (bad.status === 0) return `Sending malformed JSON failed (${bad.error}). Catch errors so the server keeps running.`;
          if (bad.status !== 400) return `Malformed JSON is the client's mistake: answer 400, got ${bad.status}.`;
          return /json/i.test(bad.json?.error?.message ?? '') || `Say what was wrong, like "Request body is not valid JSON". Got ${bad.text}.`;
        }),
    },
    {
      name: 'Errors never crash the server',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          const invalid = await api.request('POST', '/tasks', { body: { title: '', priority: 9 } });
          if (invalid.status === 0) return `A request that fails validation failed (${invalid.error}). Add a catch to the main handler.`;
          if (invalid.status !== 400) return `Validation errors (HttpError 400) should be sent with their status, got ${invalid.status}.`;
          if (!Array.isArray(invalid.json?.error?.details)) return `Send the HttpError's details too, so the client knows which fields are wrong. Got ${invalid.text}.`;
          const badId = await api.request('PATCH', '/tasks/abc', { body: { done: true } });
          if (badId.status !== 400) return `PATCH /tasks/abc should be 400 (bad id), got ${badId.status || badId.error}.`;
          const after = await api.request('GET', '/tasks');
          return after.status === 200 || `After a few bad requests the server should still answer. GET /tasks ${after.error ?? `gave ${after.status}`}.`;
        }),
    },
  ],
  takeaway: `
A server is long-lived: one request's mistake must never take down everyone else's. Validate at the edge,
turn every error into an honest status code in one place, and give clients what they need next (the
created resource and its Location). The rest of the back-end lessons build on this same small app.
`,
};
