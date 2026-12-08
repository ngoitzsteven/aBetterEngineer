import { withApi } from '../../src/api-runner.js';

const json = v => JSON.stringify(v);
const nextLink = res => /<([^>]+)>\s*;\s*rel="?next"?/.exec(res.headers.get('link') ?? '')?.[1];

export default {
  id: 'api-design',
  title: 'API design and input validation',
  summary: 'Validate input against a schema, give every error the same shape, page through results with a cursor, and rename a field without breaking old clients.',
  example: 'src/examples/29-api-design/api-contract.md',
  concept: `
An API is a contract: once someone depends on it, every detail is a promise.

  - Validate at the boundary. Describe each field in a schema (type, length, allowed values) and reject
    anything else with 400 and a list of problems. Unknown fields are errors, not silently dropped.
  - One error shape for every failure, so clients write one error handler: { "error": { "message", "details" } }.
  - Never return an unbounded list. Paginate: limit sets the page size, and a cursor (an opaque token for
    "after this item") marks where the next page starts. Offsets (?page=3) skip or repeat items when rows
    are added or deleted between requests; cursors do not.
  - Backwards compatibility: adding a field is safe; removing or renaming one breaks clients. Rename by
    adding the new name, keeping the old one working (deprecated), and removing it only in a new version.
  - Document the contract (OpenAPI) so clients do not have to read your code.
`,
  task: `
Fix api/src/validate.js and api/src/app.js (npm test in api/ runs the API's tests).

1. Validation: check() only looks at types, and unknown fields are ignored. POST /tasks accepts an empty
   title, priority 7, 1.5 or 12 tags. Enforce every rule in taskSchema (trim, minLength, maxLength, enum,
   min, max, minItems, maxItems, items) and reject unknown fields with "is not a known field".
2. Errors come back in three shapes: plain text for 404 and 405, { message, errors } for HttpErrors, and
   { error: "..." } for store errors (and a bare string for 500). Use sendError everywhere so every error is
   { "error": { "message": "...", "details": [...] } }. Keep the Allow header on 405.
3. Pagination: GET /tasks returns every task. Accept limit (1 to 100, default 50) and cursor, and when there
   are more tasks send a Link header: </tasks?limit=3&cursor=...>; rel="next". The cursor must not break when
   a task is deleted between pages, so do not use an offset: encode the last id (store.list takes afterId).
4. Rename: done was renamed to completed, and the task board (which still sends and reads done) broke.
   Keep completed, but also accept done in requests and send it in responses. Sending both with different
   values is a 400.
`,
  hints: [
    'Open src/examples/29-api-design/api-contract.md: it designs a different API (bookings) with a schema validator, one error shape, cursor pagination and a deprecated field.',
    '1: in check(), switch on rule.type and test each rule that exists, like if (rule.maxLength !== undefined && text.length > rule.maxLength). For arrays, call check(rule.items, item) for each item. 3: ask store.list for limit + 1 rows: if you get them, there is a next page, and its cursor is the last id on this page (Buffer.from(`id:${id}`).toString(\'base64url\')). 4: a present(task) function that adds done: task.completed, used by every route that returns a task.',
    '2: replace both res.writeHead blocks with throw new HttpError(404, ...) and res.setHeader(\'Allow\', ...); throw new HttpError(405, ...), and in the catch use sendError(res, status, message, details) for all three cases. 4: in validateTask, before validating: if (body.done !== undefined && body.completed === undefined) body = { ...body, completed: body.done }; add done: { type: \'boolean\' } back to taskSchema, and after validating throw a 400 if value.done !== value.completed.',
  ],
  checks: [
    {
      name: 'Input is validated against the schema',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          const bad = [
            [{ title: '   ' }, 'title', 'a title that is only spaces'],
            [{ title: 'x'.repeat(121) }, 'title', 'a 121-character title'],
            [{ title: 'Ok', priority: 7 }, 'priority', 'priority 7'],
            [{ title: 'Ok', priority: 1.5 }, 'priority', 'priority 1.5'],
            [{ title: 'Ok', colour: 'red' }, 'colour', 'an unknown field (colour)'],
            [{ title: 'Ok', tags: ['fine', ''] }, 'tags', 'an empty tag'],
            [{ title: 'Ok', tags: [1] }, 'tags', 'a tag that is a number'],
            [{ title: 'Ok', tags: Array.from({ length: 11 }, (_, i) => `t${i}`) }, 'tags', '11 tags (the limit is 10)'],
            [{ title: 'Ok', listId: 0 }, 'listId', 'listId 0'],
          ];
          for (const [body, field, what] of bad) {
            const res = await api.request('POST', '/tasks', { body });
            if (res.status !== 400) return `POST /tasks with ${what} should be 400, got ${res.status || res.error}.`;
            const details = res.json?.error?.details;
            if (Array.isArray(details) && !details.some(d => d.field === field)) return `The 400 for ${what} should list a problem for "${field}" in error.details. Got ${res.text}.`;
          }
          const ok = await api.request('POST', '/tasks', { body: { title: '  Trim me  ', tags: ['a'] } });
          if (ok.status !== 201) return `A valid task should still be created (201), got ${ok.status}: ${ok.text}.`;
          return ok.json?.title === 'Trim me' || `Titles should be trimmed: got ${json(ok.json?.title)}.`;
        }),
    },
    {
      name: 'Every error has the same shape',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          await api.request('POST', '/lists', { body: { name: 'Work' } });
          const cases = [
            ['GET', '/tasks/9999', undefined, 404],
            ['GET', '/nope', undefined, 404],
            ['DELETE', '/tasks', undefined, 405],
            ['POST', '/tasks', { title: '' }, 400],
            ['POST', '/lists', { name: 'Work' }, 409],
            ['POST', '/lists/1/tasks', { taskIds: [9999] }, 400],
          ];
          for (const [method, url, body, status] of cases) {
            const res = await api.request(method, url, { body });
            const label = `${method} ${url}${body ? ` ${json(body)}` : ''}`;
            if (res.status !== status) return `${label} should be ${status}, got ${res.status || res.error}.`;
            if (!/application\/json/.test(res.headers.get('content-type') ?? '')) return `${label} answered ${res.headers.get('content-type')}: errors should be JSON too.`;
            if (typeof res.json?.error?.message !== 'string') return `${label} answered ${res.text}. Use one shape: { "error": { "message": "..." } }.`;
            if (status === 405 && !res.headers.get('allow')) return 'The 405 lost its Allow header.';
          }
          const invalid = await api.request('POST', '/tasks', { body: { title: '' } });
          return Array.isArray(invalid.json?.error?.details) || `Validation errors should keep their list of problems in error.details. Got ${invalid.text}.`;
        }),
    },
    {
      name: 'GET /tasks is paginated with a cursor',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          for (let i = 1; i <= 7; i++) await api.request('POST', '/tasks', { body: { title: `Task ${i}` } });
          const first = await api.request('GET', '/tasks?limit=3');
          if (first.status !== 200) return `GET /tasks?limit=3 should be 200, got ${first.status || first.error}.`;
          if (first.json?.length !== 3) return `GET /tasks?limit=3 returned ${first.json?.length} tasks, not 3.`;
          const next = nextLink(first);
          if (!next) return `There are more tasks, so send a Link header with rel="next". Got ${json(first.headers.get('link'))}.`;
          // A task on the page already seen is deleted: an offset would now skip a task.
          await api.request('DELETE', `/tasks/${first.json[1].id}`);
          const second = await api.request('GET', next);
          const ids = (second.json ?? []).map(t => t.id);
          if (json(ids) !== json([4, 5, 6])) return `After deleting task 2, the next page should be [4,5,6], got ${json(ids)}. Use a cursor (the last id), not an offset.`;
          const last = await api.request('GET', nextLink(second) ?? '/missing-link');
          if (json((last.json ?? []).map(t => t.id)) !== '[7]') return `The last page should be [7], got ${last.text}.`;
          if (nextLink(last)) return 'The last page should not have a next link.';
          for (const q of ['limit=0', 'limit=101', 'limit=abc', 'cursor=nonsense']) {
            const res = await api.request('GET', `/tasks?${q}`);
            if (res.status !== 400) return `GET /tasks?${q} should be 400, got ${res.status}.`;
          }
          for (let i = 8; i <= 55; i++) await api.request('POST', '/tasks', { body: { title: `Task ${i}` } });
          const all = await api.request('GET', '/tasks');
          return all.json?.length === 50 || `Without a limit, GET /tasks should return a page of 50, got ${all.json?.length}.`;
        }),
    },
    {
      name: 'Old clients that use done still work',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          const created = await api.request('POST', '/tasks', { body: { title: 'Old client', done: true } });
          if (created.status !== 201) return `POST /tasks with done: true (the old name) should still work, got ${created.status}: ${created.text}.`;
          if (created.json?.completed !== true) return `done: true should set completed: true, got ${json(created.json)}.`;
          if (created.json?.done !== true) return `Responses should still include done for old clients, got ${json(created.json)}.`;
          const listed = await api.request('GET', '/tasks');
          if (listed.json?.[0]?.done !== true) return 'GET /tasks should include done on every task too.';
          const patched = await api.request('PATCH', `/tasks/${created.json.id}`, { body: { completed: false } });
          if (patched.json?.done !== false) return `After PATCH { completed: false }, done should be false too. Got ${patched.text}.`;
          const both = await api.request('PATCH', `/tasks/${created.json.id}`, { body: { done: true, completed: false } });
          return both.status === 400 || `Sending done: true and completed: false together is contradictory: answer 400, got ${both.status}.`;
        }),
    },
  ],
  takeaway: `
Clients cannot read your code, only your responses. Strict validation, one error shape, bounded pages
and changes that never break existing callers are what make an API something people can build on. When
a breaking change is unavoidable, it gets a new version and a deprecation period, not a surprise.
`,
};
