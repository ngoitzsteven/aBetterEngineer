// The task API: routes, CORS and error handling, on plain node:http.
import { HttpError, readJson, sendError, sendJson } from './http.js';
import { createRouter } from './router.js';
import { StoreError } from './store.js';
import { listSchema, moveSchema, parseId, validate, validateTask } from './validate.js';

const present = task => task;

/** Reads the filters for GET /tasks from the query string. */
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
  if (problems.length) throw new HttpError(400, 'Invalid query', problems);
  return options;
}

/**
 * Builds the request handler. Pass it to http.createServer().
 * @param {{ store: ReturnType<import('./store.js').openStore>, allowedOrigin?: string }} options
 */
export function createApp({ store, allowedOrigin = 'http://localhost:3333' }) {
  const router = createRouter();

  // Collection: /tasks?listId=&completed=&tag=
  router.add('GET', '/tasks', ({ res, url }) => {
    const options = parseListQuery(url.searchParams);
    sendJson(res, 200, store.list(options).map(present));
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
      if (!match) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        return res.end('Not found');
      }
      if (match.allowed) {
        res.writeHead(405, { 'Content-Type': 'text/plain', Allow: match.allowed.join(', ') });
        return res.end(`${req.method} is not allowed`);
      }
      await match.handler({ req, res, url, params: match.params });
    } catch (err) {
      if (err instanceof HttpError) return sendJson(res, err.status, { message: err.message, errors: err.details });
      if (err instanceof StoreError) return sendJson(res, STORE_ERROR_STATUS[err.kind] ?? 500, { error: err.message });
      console.error(err);
      sendJson(res, 500, 'Internal server error');
    }
  };
}

const STORE_ERROR_STATUS = { not_found: 404, conflict: 409, invalid: 400 };
