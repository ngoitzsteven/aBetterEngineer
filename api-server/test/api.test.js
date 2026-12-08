// Tests the API over real HTTP: start it on a free port with an in-memory database, then call it with fetch.
import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';
import { openStore } from '../src/store.js';

let server;
let base;

before(async () => {
  server = http.createServer(createApp({ store: openStore(':memory:') }));
  await new Promise(resolve => server.listen(0, resolve));
  base = `http://localhost:${server.address().port}`;
});

after(() => server.close());

const json = (method, path, body) =>
  fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });

test('POST /tasks creates a task: 201, the task, and a Location header', async () => {
  const res = await json('POST', '/tasks', { title: '  Write tests  ', priority: 1 });
  assert.equal(res.status, 201);
  const task = await res.json();
  assert.deepEqual(task, { id: task.id, title: 'Write tests', done: false, priority: 1 });
  assert.equal(res.headers.get('location'), `/tasks/${task.id}`);
});

test('GET /tasks/:id returns 404 for an unknown id and 400 for a bad one', async () => {
  assert.equal((await fetch(`${base}/tasks/9999`)).status, 404);
  assert.equal((await fetch(`${base}/tasks/abc`)).status, 400);
});

test('invalid input gets a 400 with details', async () => {
  const res = await json('POST', '/tasks', { title: '', priority: 7 });
  assert.equal(res.status, 400);
  const { error } = await res.json();
  assert.deepEqual(error.details.map(d => d.field), ['title', 'priority']);
});

test('malformed JSON is a 400, and the server keeps working', async () => {
  const res = await fetch(`${base}/tasks`, { method: 'POST', body: '{oops' });
  assert.equal(res.status, 400);
  assert.equal((await fetch(`${base}/tasks`)).status, 200);
});

test('PUT is idempotent', async () => {
  const body = { title: 'Same', done: false, priority: 2 };
  assert.equal((await json('PUT', '/tasks/500', body)).status, 201);
  assert.equal((await json('PUT', '/tasks/500', body)).status, 200);
  const all = await (await fetch(`${base}/tasks`)).json();
  assert.equal(all.filter(t => t.id === 500).length, 1);
});

test('PATCH changes one field and DELETE removes the task', async () => {
  const { id } = await (await json('POST', '/tasks', { title: 'Temp' })).json();
  const patched = await (await json('PATCH', `/tasks/${id}`, { done: true })).json();
  assert.equal(patched.done, true);
  assert.equal((await fetch(`${base}/tasks/${id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await fetch(`${base}/tasks/${id}`)).status, 404);
});

test('unknown routes are 404 and wrong methods are 405 with Allow', async () => {
  assert.equal((await fetch(`${base}/nope`)).status, 404);
  const res = await fetch(`${base}/tasks`, { method: 'DELETE' });
  assert.equal(res.status, 405);
  assert.equal(res.headers.get('allow'), 'GET, POST');
});
