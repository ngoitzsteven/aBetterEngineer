# Building an API with Node.js

## What it is
A back-end API is a program that listens on a port, receives HTTP requests and answers them, usually with JSON. In Node.js the core is one function: `http.createServer((req, res) => { ... })`. Frameworks like Express or Fastify add routing, body parsing and middleware on top, but they all wrap that same function. Our task API in `api/` uses plain `node:http` so you can see every step.

## Why it matters
The front end is only half of most products. Someone has to store data, enforce rules and keep the service up when thousands of users send requests, some of them broken or hostile. Back-end code runs for weeks without restarting, so a bug that throws on one bad request does not fail one user: it takes the process down for everyone.

## A small example
```js
import http from 'node:http';

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true }));
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: { message: 'Not found' } }));
});

server.listen(process.env.PORT ?? 4000);
```
The full worked example is in `src/examples/27-node-api/anatomy.md`.

## Key terms
- **Route**: a method plus a path pattern (`GET /tasks/:id`) mapped to a handler function.
- **Path parameter**: a variable part of the path, like the `42` in `/tasks/42`.
- **Request body stream**: the body arrives in chunks; you collect them before parsing.
- **Validation**: checking input at the boundary so the rest of the code can trust it.
- **Middleware**: code that runs around every handler, like logging, CORS or error handling.
- **Error-handling middleware**: one place that turns every thrown error into an HTTP response.
- **Environment variable**: configuration (`PORT`, `DB_FILE`) passed in from outside the code.
- **Event loop**: Node runs your JavaScript on one thread; slow work must be async or it blocks every request.

## Check your understanding
1. What happens to every other user if one request handler throws and nothing catches it?
2. Why should malformed JSON be a 400 and not a 500?
3. After a POST creates something, what does the client need in the response?
4. Why read the port from an environment variable instead of writing 4000 in the code?

## Further reading
- Node.js: Anatomy of an HTTP transaction https://nodejs.org/en/learn/modules/anatomy-of-an-http-transaction
- Node.js http module docs https://nodejs.org/api/http.html
- Express: Error handling https://expressjs.com/en/guide/error-handling.html
- The Twelve-Factor App: Config https://12factor.net/config
