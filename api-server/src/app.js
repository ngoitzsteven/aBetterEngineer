// The task API: routes, CORS and error handling, on plain node:http.
import { HttpError, readJson, sendError, sendJson } from './http.js';
import { createRouter } from './router.js';
import { StoreError } from './store.js';
import { listSchema, moveSchema, parseId, validate, validateTask } from './validate.js';

const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;

/**
 * What a task looks like in a response. `done` is the old name of `completed`: it is still sent so
 * clients written before the rename keep working. Removing it would be a breaking change (a new version).
 */
const present = task => ({ ...task, done: task.completed });

/** A cursor is an opaque string to the client. Inside, it is the id of the last task on the page. */
const encodeCursor = id => Buffer.from(`id:${id}`).toString('base64url');
function decodeCursor(cursor) {
  const match = /^id:([1-9]\d*)$/.exec(Buffer.from(cursor, 'base64url').toString('utf8'));
  if (!match) throw new HttpError(400, 'Invalid cursor', [{ field: 'cursor', message: 'is not a cursor this API returned' }]);
  return Number(match[1]);
}

/** Reads the filters and paging options for GET /tasks from the query string. */
function parseListQuery(query) {
  const options = {};
  const problems = [];
  if (query.has('listId')) {
    if (/^[1-9]\d*$/.test(query.get('listId'))) options.listId = Number(query.get('listId'));
    else problems.push({ field: 'listId', message: 'must be a positive whole number' });
  }
  const completed = query.get('completed') ?? query.get('done');
  if (completed !== null) {
    if (completed === 'true' || completed === 'false') options.completed = completed === 'true';
    else problems.push({ field: 'completed', message: 'must be true or false' });
  }
  if (query.has('tag')) options.tag = query.get('tag');
  options.limit = DEFAULT_PAGE_SIZE;
  if (query.has('limit')) {
    const limit = Number(query.get('limit'));
    if (Number.isInteger(limit) && limit >= 1 && limit <= MAX_PAGE_SIZE) options.limit = limit;
    else problems.push({ field: 'limit', message: `must be a whole number from 1 to ${MAX_PAGE_SIZE}` });
  }
  if (problems.length) throw new HttpError(400, 'Invalid query', problems);
  if (query.has('cursor')) options.afterId = decodeCursor(query.get('cursor'));
  return options;
}

/**
 * Builds the request handler. Pass it to http.createServer().
 * @param {{ store: ReturnType<import('./store.js').openStore>, allowedOrigin?: string }} options
 */
export function createApp({ store, allowedOrigin = 'http://localhost:3333' }) {
  const router = createRouter();

  // Collection: /tasks?listId=&completed=&tag=&limit=&cursor=
  router.add('GET', '/tasks', ({ res, url }) => {
    const options = parseListQuery(url.searchParams);
    // Ask for one more than a page: if it comes back, there is a next page.
    const rows = store.list({ ...options, limit: options.limit + 1 });
    const page = rows.slice(0, options.limit);
    const headers = {};
    if (rows.length > options.limit) {
      const next = new URLSearchParams(url.searchParams);
      next.set('limit', String(options.limit));
      next.set('cursor', encodeCursor(page.at(-1).id));
      headers.Link = `</tasks?${next}>; rel="next"`;
    }
    sendJson(res, 200, page.map(present), headers);
  });

  router.add('POST', '/tasks', async ({ req, res }) => {
    const input = validateTask(await readJson(req), ['title']);
    const task = store.create(input);
    // 201 Created, with the new task and where to find it.
    sendJson(res, 201, present(task), { Location: `/tasks/${task.id}` });
  });

  // One task: /tasks/:id
  router.add('GET', '/tasks/:id', ({ res, params }) => {
    const task = store.get(parseId(params.id));
    if (!task) throw new HttpError(404, `Task ${params.id} not found`);
    sendJson(res, 200, present(task));
  });

  // PUT replaces the whole task at a known id, creating it if needed. Sending it twice changes nothing
  // the second time (idempotent), so a client can safely retry after a network error.
  router.add('PUT', '/tasks/:id', async ({ req, res, params }) => {
    const id = parseId(params.id);
    const input = validateTask(await readJson(req), ['title', 'completed', 'priority']);
    const { task, created } = store.put(id, input);
    sendJson(res, created ? 201 : 200, present(task));
  });

  router.add('PATCH', '/tasks/:id', async ({ req, res, params }) => {
    const id = parseId(params.id);
    const changes = validateTask(await readJson(req));
    const task = store.update(id, changes);
    if (!task) throw new HttpError(404, `Task ${params.id} not found`);
    sendJson(res, 200, present(task));
  });

  router.add('DELETE', '/tasks/:id', ({ res, params }) => {
    if (!store.remove(parseId(params.id))) throw new HttpError(404, `Task ${params.id} not found`);
    sendJson(res, 204);
  });

  // Lists: /lists
  router.add('GET', '/lists', ({ res }) => sendJson(res, 200, store.lists()));

  router.add('POST', '/lists', async ({ req, res }) => {
    const { name } = validate(listSchema, await readJson(req), ['name'], 'Invalid list');
    const list = store.createList(name);
    sendJson(res, 201, list, { Location: `/lists/${list.id}` });
  });

  // Move tasks into a list: POST /lists/2/tasks with { "taskIds": [1, 5] }. All move, or none do.
  router.add('POST', '/lists/:id/tasks', async ({ req, res, params }) => {
    const listId = parseId(params.id, 'list id');
    const { taskIds } = validate(moveSchema, await readJson(req), ['taskIds']);
    sendJson(res, 200, { moved: store.moveTasks(taskIds, listId) });
  });

  /** CORS: tells the browser which other origin (the front end) may read our responses. */
  function setCorsHeaders(req, res) {
    if (req.headers.origin === allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      res.setHeader('Access-Control-Expose-Headers', 'Location, Link');
      res.setHeader('Vary', 'Origin');
    }
  }

  return async function handle(req, res) {
    setCorsHeaders(req, res);
    try {
      // Preflight: before a cross-origin POST/PUT/PATCH/DELETE with JSON, the browser asks first.
      if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        res.setHeader('Access-Control-Max-Age', '600');
        return sendJson(res, 204);
      }
      const url = new URL(req.url, 'http://localhost');
      const match = router.match(req.method, url.pathname);
      if (!match) throw new HttpError(404, `No route for ${req.method} ${url.pathname}`);
      if (match.allowed) {
        res.setHeader('Allow', match.allowed.join(', '));
        throw new HttpError(405, `${req.method} is not allowed on ${url.pathname}`);
      }
      await match.handler({ req, res, url, params: match.params });
    } catch (err) {
      // Error-handling "middleware": every failure becomes the same JSON shape, and the server keeps running.
      if (err instanceof HttpError) return sendError(res, err.status, err.message, err.details);
      if (err instanceof StoreError) return sendError(res, STORE_ERROR_STATUS[err.kind] ?? 500, err.message);
      console.error(err);
      sendError(res, 500, 'Internal server error');
    }
  };
}

const STORE_ERROR_STATUS = { not_found: 404, conflict: 409, invalid: 400 };
