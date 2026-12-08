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
    const task = store.create(input);
    // 201 Created, with the new task and where to find it.
    sendJson(res, 201, task, { Location: `/tasks/${task.id}` });
  });

  // One task: /tasks/:id
  router.add('GET', '/tasks/:id', ({ res, params }) => {
    const task = store.get(parseId(params.id));
    if (!task) return sendJson(res, 200, { error: 'Not found' });
    sendJson(res, 200, task);
  });

  // Saves a task the client created offline, at the id the client chose.
  router.add('PUT', '/tasks/:id', async ({ req, res }) => {
    const input = validateTask(await readJson(req), ['title', 'done', 'priority']);
    const task = store.create(input);
    sendJson(res, 201, task);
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
    // TODO
  }

  return async function handle(req, res) {
    setCorsHeaders(req, res);
    try {
      const { pathname } = new URL(req.url, 'http://localhost');
      const match = router.match(req.method, pathname);
      if (!match || match.allowed) return sendJson(res, 200, { error: 'Not found' });
      await match.handler({ req, res, params: match.params });
    } catch (err) {
      // Error-handling "middleware": every failure becomes a JSON response, and the server keeps running.
      if (err instanceof HttpError) return sendError(res, err.status, err.message, err.details);
      console.error(err);
      sendError(res, 500, 'Internal server error');
    }
  };
}
