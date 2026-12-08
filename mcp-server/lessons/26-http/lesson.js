import { withApi } from '../../src/api-runner.js';

const APP = 'api/src/app.js';
const NOTES = 'api/notes/curl.md';
const FRONT_END = 'http://localhost:3333';
const json = v => JSON.stringify(v);

export default {
  id: 'http',
  title: 'How the web works: HTTP, DNS and TLS',
  summary: 'Return correct status codes, let the front end call the API with CORS, make PUT idempotent, and read a raw HTTP exchange with curl.',
  example: 'src/examples/26-http/request-walkthrough.md',
  concept: `
Every time a browser loads a page or calls an API: DNS turns the host name into an IP address, a TCP
connection is opened (and TLS encrypts it for https), the client sends an HTTP request, and the server
sends back a response.

  - Request: a method (GET read, POST create, PUT replace, PATCH change, DELETE remove), a path, headers,
    and sometimes a body.
  - Response: a status code, headers, and a body. 2xx success (200 OK, 201 Created, 204 No Content),
    4xx the client's mistake (400 bad input, 404 not found, 405 wrong method), 5xx the server's fault.
    Clients and tools rely on the status, so an error must never be sent as 200.
  - HTTP is stateless: each request stands alone. Cookies and tokens carry state between requests.
  - Idempotent: doing it twice has the same effect as once. GET, PUT and DELETE are; POST is not.
    A client can safely retry an idempotent request after a network error.
  - Same-origin policy: a page from localhost:3333 may not read responses from localhost:4000 unless that
    server says so with CORS headers (Access-Control-Allow-Origin). For JSON POSTs the browser first
    sends a preflight OPTIONS request asking which methods and headers are allowed.
`,
  task: `
This lesson uses the task API in the api/ folder of your project. Run it with: cd api, then npm start
(it listens on http://localhost:4000). Fix api/src/app.js:

1. Status codes: GET /tasks/9999 answers 200 with {"error":"Not found"}. Unknown paths and wrong methods do
   the same. Return 404 for a missing task or path, and 405 with an Allow header (for example "GET, POST")
   for a wrong method, using the JSON error shape { "error": { "message": "..." } } (sendError does this).
2. CORS: the task board at ${FRONT_END} cannot call the API. Send Access-Control-Allow-Origin for that origin
   (and Vary: Origin), and answer preflight OPTIONS requests with 204 plus Access-Control-Allow-Methods
   (GET, POST, PUT, PATCH, DELETE) and Access-Control-Allow-Headers (Content-Type).
3. Idempotent PUT: PUT /tasks/:id creates a NEW task every time, so a retried request makes duplicates.
   Make it create or replace the task at that id: 201 the first time, 200 after that (store.put does this).
4. curl: send a POST that creates a task with curl -i, and fill in api/notes/curl.md with the command, the full
   output, and one line explaining each response header.
`,
  hints: [
    'Open src/examples/26-http/request-walkthrough.md. It follows one request from DNS to response, explains each header, and shows a CORS preflight.',
    '1: throw new HttpError(404, ...) is turned into a JSON error by the catch at the bottom; router.match returns { allowed } when the path exists with other methods, so set the Allow header and throw a 405. 2: in setCorsHeaders, check req.headers.origin === allowedOrigin; handle req.method === "OPTIONS" before routing. 3: const { task, created } = store.put(parseId(params.id), input).',
    '2: if (req.method === \'OPTIONS\') { res.setHeader(\'Access-Control-Allow-Methods\', \'GET, POST, PUT, PATCH, DELETE\'); res.setHeader(\'Access-Control-Allow-Headers\', \'Content-Type\'); return sendJson(res, 204); }  4: curl -i -X POST http://localhost:4000/tasks -H "Content-Type: application/json" -d \'{"title":"Learn HTTP"}\'',
  ],
  checks: [
    {
      name: 'Errors use the right status codes',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          const missing = await api.request('GET', '/tasks/9999');
          if (missing.status !== 404) return `GET /tasks/9999 should be 404, got ${missing.status || missing.error}.`;
          if (typeof missing.json?.error?.message !== 'string') return `A 404 should still be JSON: { "error": { "message": "..." } }. Got ${missing.text}.`;
          const nowhere = await api.request('GET', '/nope');
          if (nowhere.status !== 404) return `GET /nope should be 404, got ${nowhere.status}.`;
          const wrong = await api.request('DELETE', '/tasks');
          if (wrong.status !== 405) return `DELETE /tasks should be 405 Method Not Allowed, got ${wrong.status}.`;
          const allow = wrong.headers.get('allow') ?? '';
          return (/GET/.test(allow) && /POST/.test(allow)) || `A 405 must say what IS allowed with an Allow header (GET, POST). Got "${allow}".`;
        }),
    },
    {
      name: 'CORS lets the front end call the API',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          const simple = await api.request('GET', '/tasks', { headers: { Origin: FRONT_END } });
          const acao = simple.headers.get('access-control-allow-origin');
          if (acao !== FRONT_END && acao !== '*') return `A GET from ${FRONT_END} should get Access-Control-Allow-Origin: ${FRONT_END}. Got ${json(acao)}.`;
          const other = await api.request('GET', '/tasks', { headers: { Origin: 'https://evil.example' } });
          if (other.headers.get('access-control-allow-origin') === 'https://evil.example') return 'Only allow the front end origin, not every origin that asks.';
          const pre = await api.request('OPTIONS', '/tasks', {
            headers: { Origin: FRONT_END, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' },
          });
          if (pre.status !== 204 && pre.status !== 200) return `The preflight OPTIONS request should get 204, got ${pre.status}.`;
          const methods = pre.headers.get('access-control-allow-methods') ?? '';
          for (const m of ['POST', 'PUT', 'PATCH', 'DELETE']) if (!methods.includes(m)) return `Access-Control-Allow-Methods should include ${m}. Got "${methods}".`;
          if (!/content-type/i.test(pre.headers.get('access-control-allow-headers') ?? '')) return 'Access-Control-Allow-Headers should include Content-Type, or the browser blocks JSON requests.';
          return pre.headers.get('access-control-allow-origin') === FRONT_END || 'The preflight response needs Access-Control-Allow-Origin too.';
        }),
    },
    {
      name: 'PUT is idempotent',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          const body = { title: 'Offline task', done: false, priority: 2 };
          const first = await api.request('PUT', '/tasks/42', { body });
          if (first.status !== 201) return `The first PUT /tasks/42 should create it: 201, got ${first.status}.`;
          if (first.json?.id !== 42) return `PUT /tasks/42 should create the task with id 42, got ${json(first.json)}.`;
          const second = await api.request('PUT', '/tasks/42', { body: { ...body, done: true } });
          if (second.status !== 200) return `Repeating PUT /tasks/42 should replace it: 200, got ${second.status}.`;
          const all = (await api.request('GET', '/tasks')).json ?? [];
          if (all.length !== 1) return `After two PUTs to the same id there should be 1 task, found ${all.length}.`;
          return all[0].done === true || 'The second PUT should replace the task (done: true).';
        }),
    },
    {
      name: 'curl.md shows a real request and explains the headers',
      run: async ({ read }) => {
        const md = await read(NOTES).catch(() => '');
        if (/^\s*TODO\s*$/m.test(md)) return 'api/notes/curl.md still has TODO sections.';
        if (!/curl\s[^\n]*-i\b|curl\s+-i/.test(md)) return 'Include the curl command, with -i so it shows the status and headers.';
        if (!/-X\s*POST/.test(md) || !/Content-Type:\s*application\/json/i.test(md)) return 'The command should POST JSON: -X POST, -H "Content-Type: application/json", and -d with a body.';
        if (!/HTTP\/[\d.]+ 201/.test(md)) return 'Paste the full output: it starts with the status line, like HTTP/1.1 201 Created.';
        if (!/^Location:\s*\/tasks\/\d+/im.test(md)) return 'The pasted output should include the Location header the API sends.';
        for (const header of ['Content-Type', 'Location', 'Connection']) {
          const explained = md.split('\n').some(l => l.includes(header) && /^\s*[-*]/.test(l) && l.split(/\s+/).length >= 8);
          if (!explained) return `Explain the ${header} header in a bullet point of its own (what it means, in your own words).`;
        }
        return true;
      },
    },
  ],
  takeaway: `
Status codes, headers and methods are the contract between every client and server on the web. Getting them
right makes your API work with browsers, caches, retries and tools you never wrote. When something odd
happens, curl -i and the DevTools Network panel show you exactly what was said, byte for byte.
`,
};
