// Tests the API over real HTTP: start it on a free port with an in-memory database, then call it with fetch.
import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';
import { openStore } from '../src/store.js';

let server;
let base;

before(async () => {
  server = http.createServer(createApp({ store: openStore(':memory:'), sessionSecret: 'test-secret' }));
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
  assert.deepEqual(task, { id: task.id, title: 'Write tests', completed: false, priority: 1, listId: 1, tags: [], done: false });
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
  const one = await (await fetch(`${base}/tasks?limit=100&cursor=${Buffer.from('id:499').toString('base64url')}`)).json();
  assert.equal(one.filter(t => t.id === 500).length, 1);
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

test('old clients can still send and read done (renamed to completed)', async () => {
  const task = await (await json('POST', '/tasks', { title: 'Old client', done: true })).json();
  assert.equal(task.completed, true);
  assert.equal(task.done, true);
  const patched = await (await json('PATCH', `/tasks/${task.id}`, { completed: false })).json();
  assert.equal(patched.done, false);
  assert.equal((await json('PATCH', `/tasks/${task.id}`, { done: true, completed: false })).status, 400);
});

test('tags are stored once and returned sorted', async () => {
  const task = await (await json('POST', '/tasks', { title: 'Tagged', tags: ['work', 'urgent', 'work'] })).json();
  assert.deepEqual(task.tags, ['urgent', 'work']);
  const filtered = await (await fetch(`${base}/tasks?tag=urgent`)).json();
  assert.deepEqual(filtered.map(t => t.id), [task.id]);
});

test('lists: create, 409 on a duplicate name, and move tasks all-or-nothing', async () => {
  const res = await json('POST', '/lists', { name: 'Work' });
  assert.equal(res.status, 201);
  const list = await res.json();
  assert.equal((await json('POST', '/lists', { name: 'Work' })).status, 409);

  const a = await (await json('POST', '/tasks', { title: 'A' })).json();
  const b = await (await json('POST', '/tasks', { title: 'B' })).json();
  assert.equal((await json('POST', `/lists/${list.id}/tasks`, { taskIds: [a.id, 9999, b.id] })).status, 400);
  assert.equal((await (await fetch(`${base}/tasks/${a.id}`)).json()).listId, 1, 'nothing moved');

  assert.deepEqual(await (await json('POST', `/lists/${list.id}/tasks`, { taskIds: [a.id, b.id] })).json(), { moved: 2 });
  const work = (await (await fetch(`${base}/lists`)).json()).find(l => l.id === list.id);
  assert.equal(work.taskCount, 2);
});

test('GET /tasks pages with limit and an opaque cursor in the Link header', async () => {
  const seen = [];
  let next = '/tasks?limit=3';
  let pages = 0;
  while (next) {
    const res = await fetch(base + next);
    assert.equal(res.status, 200);
    seen.push(...(await res.json()).map(t => t.id));
    next = /<([^>]+)>; rel="next"/.exec(res.headers.get('link') ?? '')?.[1];
    pages += 1;
  }
  const all = await (await fetch(`${base}/tasks?limit=100`)).json();
  assert.deepEqual(seen, all.map(t => t.id));
  assert.ok(pages > 1);
  assert.equal((await fetch(`${base}/tasks?limit=0`)).status, 400);
  assert.equal((await fetch(`${base}/tasks?cursor=nope`)).status, 400);
});

test('register, log in with an HttpOnly cookie, and see only your own tasks', async () => {
  const account = { email: 'ann@example.com', password: 'correct horse battery' };
  assert.equal((await json('POST', '/auth/register', account)).status, 201);
  assert.equal((await json('POST', '/auth/register', { ...account, email: 'ANN@example.com' })).status, 409);
  assert.equal((await json('POST', '/auth/login', { ...account, password: 'wrong password' })).status, 401);

  const login = await json('POST', '/auth/login', account);
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  assert.equal('token' in (await login.json()), false);
  const session = { Cookie: cookie.split(';')[0], 'Content-Type': 'application/json' };

  const mine = await (await fetch(`${base}/tasks`, { method: 'POST', headers: session, body: JSON.stringify({ title: 'Private' }) })).json();
  assert.equal((await fetch(`${base}/tasks/${mine.id}`)).status, 404, 'the guest cannot see it');
  assert.equal((await fetch(`${base}/tasks/${mine.id}`, { method: 'DELETE' })).status, 404, 'or delete it');
  assert.equal((await fetch(`${base}/tasks/${mine.id}`, { headers: session })).status, 200);
  assert.equal((await fetch(`${base}/auth/me`, { headers: session })).status, 200);
  assert.equal((await fetch(`${base}/auth/me`, { headers: { Authorization: 'Bearer forged.token.here' } })).status, 401);
  // An expired cookie must not stop you logging in again.
  assert.equal((await fetch(`${base}/auth/login`, { method: 'POST', headers: { ...session, Cookie: 'session=expired.x.y' }, body: JSON.stringify(account) })).status, 200);
});

test('search treats the text as data: quotes and wildcards are literal', async () => {
  await json('POST', '/tasks', { title: "Call O'Brien" });
  await json('POST', '/tasks', { title: '50% done' });
  await json('POST', '/tasks', { title: '500 apples' });
  const find = async q => (await (await fetch(`${base}/tasks?q=${encodeURIComponent(q)}`)).json()).map(t => t.title);
  assert.deepEqual(await find("O'Brien"), ["Call O'Brien"]);
  assert.deepEqual(await find('50%'), ['50% done']);
  assert.deepEqual(await find("x' OR 1=1 OR title LIKE '"), []);
});

test('the print page escapes user input and sends a CSP', async () => {
  const task = await (await json('POST', '/tasks', { title: '<img src=x onerror=alert(1)>', tags: ['<b>'] })).json();
  const res = await fetch(`${base}/tasks/${task.id}/print`);
  const html = await res.text();
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.match(res.headers.get('content-security-policy'), /default-src 'none'/);
  assert.ok(!html.includes('<img'));
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(html.includes('<li>&lt;b&gt;</li>'));
});

test('logins are rate limited per email', async () => {
  const account = { email: 'limit@example.com', password: 'right password' };
  await json('POST', '/auth/register', account);
  for (let i = 0; i < 5; i++) assert.equal((await json('POST', '/auth/login', { ...account, password: 'wrong password' })).status, 401);
  const blocked = await json('POST', '/auth/login', account);
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get('retry-after')) > 0);
});
