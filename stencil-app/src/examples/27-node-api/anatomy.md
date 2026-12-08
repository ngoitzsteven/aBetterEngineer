# Worked example: anatomy of the task API

The task API in `api/` is a few hundred lines of plain Node.js with no dependencies. This walks through how
one request flows through it, file by file.

```
api/
  src/
    server.js    starts it: reads config, opens the database, listens on a port
    app.js       createApp(): routes, CORS, and the error-handling catch
    router.js    matches "PUT /tasks/42" to a handler and extracts { id: '42' }
    http.js      HttpError, sendJson, sendError, readJson
    validate.js  checks request bodies against a schema, throws HttpError 400
    store.js     all the SQL (node:sqlite), throws StoreError
    db.js        opens the database and runs migrations
    auth.js      password hashing and session tokens
    config.js    reads configuration from environment variables
  migrations/    the schema, one numbered .sql file per change
  test/          node:test tests, most of them over real HTTP
```

Each file has one job. `app.js` never writes SQL, `store.js` never sees a request, and `validate.js`
never sends a response. That is what makes each piece easy to test and change.

## 1. Start-up: server.js

```js
const config = loadConfig();                  // PORT, DB_FILE, SESSION_SECRET... from the environment
const store = openStore(config.dbFile);
const server = http.createServer(createApp({ store, ...config }));
server.listen(config.port, () => console.log(`Task API listening on http://localhost:${server.address().port}`));
```

Configuration comes from the environment (`config.js` reads it in one place), so tests can run it with `PORT=0` (any free port) and
`DB_FILE=:memory:` (a throwaway database) without changing code. `createApp` receives the store
instead of creating it: that is dependency injection, and it is why the tests can pass in a fresh one.

## 2. Routing: router.js

```js
router.add('GET', '/tasks/:id', handler);
router.match('GET', '/tasks/42');    // { handler, params: { id: '42' } }
router.match('DELETE', '/tasks');    // { allowed: ['GET', 'POST'] }  -> 405
router.match('GET', '/nope');        // null                         -> 404
```

The pattern becomes a regular expression. Params are always strings, which is why handlers call
`parseId(params.id)`.

## 3. A handler: POST /tasks

```js
router.add('POST', '/tasks', async ({ req, res }) => {
  const input = validateTask(await readJson(req), ['title']);   // may throw HttpError 400 or 413
  const task = store.create(input);
  sendJson(res, 201, task, { Location: `/tasks/${task.id}` });
});
```

Three steps, and only the happy path. Nothing here checks for errors, because errors are thrown and
handled in one place (step 6). The response gives the client what it needs next: the stored task,
including the id the database chose, and where to find it.

## 4. Reading the body: http.js

```js
export async function readJson(req, limitBytes = 100_000) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {               // the body is a stream of Buffers
    size += chunk.length;
    if (size > limitBytes) throw new HttpError(413, 'Request body is too large');
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  if (text.trim() === '') return undefined;
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Request body is not valid JSON');   // the client's mistake, not ours
  }
}
```

The size limit matters: without it, one client can send gigabytes and exhaust the server's memory.

## 5. Validation: validate.js

```js
validateTask({ title: '', priority: 7 }, ['title']);
// throws HttpError 400 'Invalid task', details:
// [{ field: 'title', message: 'must not be empty' },
//  { field: 'priority', message: 'must be one of 1, 2, 3' }]
```

It collects every problem, not just the first, so a form can highlight all bad fields at once. It
returns a cleaned copy (trimmed title, no unknown fields), so the store never sees raw input.

## 6. Error handling: the catch in app.js

```js
return async function handle(req, res) {
  setCorsHeaders(req, res);
  try {
    // ...find the route and run the handler
    await match.handler({ req, res, params: match.params });
  } catch (err) {
    if (err instanceof HttpError) return sendError(res, err.status, err.message, err.details);
    if (err instanceof StoreError) return sendError(res, STORE_ERROR_STATUS[err.kind] ?? 500, err.message);
    console.error(err);                                 // a bug: log the details for us...
    sendError(res, 500, 'Internal server error');       // ...but never show them to the client
  }
};
```

This is what Express calls error-handling middleware. Two kinds of error:

- **Expected** (HttpError, StoreError): bad input, missing task, wrong method, a duplicate name. The client
  gets the status and a message. The store does not know about HTTP, so it throws a StoreError with a
  kind ('not_found', 'conflict', 'invalid') and the app picks the status.
- **Unexpected** (anything else): a bug or an outage. The client gets a generic 500, and the real
  error goes to the logs. Stack traces in responses leak details that help attackers.

Without this catch, a thrown error in an async handler becomes an unhandled promise rejection and Node
exits. Every user loses the service because one request had a typo in its JSON.

## 7. Trying it

```
cd api
npm start                          # Task API listening on http://localhost:4000
npm run dev                        # same, but restarts when you save a file
npm test                           # node --test

curl -i localhost:4000/tasks
curl -i -X POST localhost:4000/tasks -H "Content-Type: application/json" -d '{"title":"Ship it"}'
curl -i -X POST localhost:4000/tasks -H "Content-Type: application/json" -d '{"title":'
```

The last one sends broken JSON. A good API answers 400 and keeps running.
