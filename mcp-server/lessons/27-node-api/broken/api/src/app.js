// The task API: routes, CORS and error handling, on plain node:http.
import { HttpError, readJson, sendError, sendJson } from './http.js';
import { createRouter } from './router.js';
import { parseId, validateTask } from './validate.js';

/**
 * Builds the request handler. Pass it to http.createServer().
 * @param {{ store: ReturnType<import('./store.js').openStore>, allowedOrigin?: string }} options
 */
export function createApp({ store, allowedOrigin = 'http://localhost:3333' }) {
  const router = createRouter();

  // Collection: /tasks
  router.add('GET', '/tasks', ({ res }) => sendJson(res, 200, store.list()));

  router.add('POST', '/tasks', async ({ req, res }) => {
    const input = validateTask(await readJson(req), ['title']);
    store.create(input);
    sendJson(res, 200);
  });

  // One task: /tasks/:id
  // PUT replaces the whole task at a known id, creating it if needed. Sending it twice changes nothing
  // the second time (idempotent), so a client can safely retry after a network error.
  router.add('PUT', '/tasks/:id', async ({ req, res, params }) => {
    const id = parseId(params.id);
    const input = validateTask(await readJson(req), ['title', 'done', 'priority']);
    const { task, created } = store.put(id, input);
    sendJson(res, created ? 201 : 200, task);
  });

  router.add('PATCH', '/tasks/:id', async ({ req, res, params }) => {
    const id = parseId(params.id);
    const changes = validateTask(await readJson(req), []);
    const task = store.update(id, changes);
    if (!task) throw new HttpError(404, `Task ${params.id} not found`);
    sendJson(res, 200, task);
  });

  router.add('DELETE', '/tasks/:id', ({ res, params }) => {
    if (!store.remove(parseId(params.id))) throw new HttpError(404, `Task ${params.id} not found`);
    sendJson(res, 204);
  });

  /** CORS: tells the browser which other origin (the front end) may read our responses. */
  function setCorsHeaders(req, res) {
    if (req.headers.origin === allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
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
      const { pathname } = new URL(req.url, 'http://localhost');
      const match = router.match(req.method, pathname);
      if (!match) throw new HttpError(404, `No route for ${req.method} ${pathname}`);
      if (match.allowed) {
        res.setHeader('Allow', match.allowed.join(', '));
        throw new HttpError(405, `${req.method} is not allowed on ${pathname}`);
      }
      await match.handler({ req, res, params: match.params });
    } finally {
      // TODO: turn errors into JSON responses instead of crashing the server
    }
  };
}
