import crypto from 'node:crypto';
import { withApi, withApiModules } from '../../src/api-runner.js';

const NOTES = 'api/notes/token-storage.md';
const SECRET = 'abe-check-secret';
const ALICE = { email: 'alice@example.com', password: 'alice password 1' };
const BOB = { email: 'bob@example.com', password: 'bob password 22' };

const b64 = value => Buffer.from(JSON.stringify(value)).toString('base64url');
/** Makes an HS256 JWT, the way a server (or an attacker who stole the secret) would. */
function makeToken(payload, { secret = SECRET, alg = 'HS256' } = {}) {
  const data = `${b64({ alg, typ: 'JWT' })}.${b64(payload)}`;
  const signature = alg === 'none' ? '' : crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${signature}`;
}
const now = () => Math.floor(Date.now() / 1000);

/** Registers and logs in. Returns the headers that carry the session (cookie, or a bearer token). */
async function logIn(api, account) {
  await api.request('POST', '/auth/register', { body: account });
  const res = await api.request('POST', '/auth/login', { body: account });
  if (res.status !== 200) return { error: `Logging in as ${account.email} answered ${res.status}: ${res.text}` };
  const cookie = res.headers.get('set-cookie');
  if (cookie) return { headers: { Cookie: cookie.split(';')[0] }, id: res.json?.id };
  if (res.json?.token) return { headers: { Authorization: `Bearer ${res.json.token}` }, id: res.json?.id };
  return { error: 'Logging in returned neither a cookie nor a token.' };
}

export default {
  id: 'auth',
  title: 'Authentication and authorization',
  summary: 'Hash passwords, make sure users can only touch their own tasks, verify token signatures and expiry, and keep the session in an HttpOnly cookie.',
  example: 'src/examples/30-auth/auth-guide.md',
  concept: `
Authentication answers "who are you?". Authorization answers "what may you do?". Most breaches are a
failure of one of the two.

  - Passwords are never stored. Store a slow, salted hash (scrypt, bcrypt, argon2) and compare hashes.
    A leaked database of fast or unsalted hashes is cracked in hours.
  - After login the server issues a session: a random id stored server-side, or a signed token like a
    JWT (header.payload.signature). Anyone can read a JWT's payload. Only the signature, checked with the
    server's secret, proves the server made it, and only the exp claim stops it working forever.
  - Authorization runs on every request, on the server: "is this task owned by this user?" Hiding a
    button in the UI is not access control.
  - Where the token lives matters: page JavaScript can read localStorage, so one XSS bug leaks every
    token. An HttpOnly cookie is sent by the browser but never readable by scripts. Secure keeps it off
    plain http, SameSite stops other sites from sending it (CSRF).
  - OAuth and OpenID Connect let users log in with another provider (Google, GitHub) instead of a password.
`,
  task: `
The task API now has accounts: POST /auth/register, POST /auth/login, POST /auth/logout and GET /auth/me.
Requests without a session act as a built-in guest user, so everything from earlier lessons still works.
Each task belongs to the user who created it.

1. api/src/auth.js stores passwords as they are. Hash them with a random salt (node:crypto has scrypt),
   and make verifyPassword compare the hash, not the text.
2. api/src/app.js: any user can PATCH or DELETE any task by id. Pass the user's id to the store, like the
   other routes do, so another user's task behaves like a missing one (404).
3. verifyToken in api/src/auth.js only decodes the token. Anyone can write {"sub": 2} and be user 2.
   Check that the algorithm is HS256, that the signature matches (HMAC-SHA256 of header.payload with the
   secret, compared with crypto.timingSafeEqual), and that exp is in the future. Otherwise return null.
4. Login returns the token in the JSON body for the front end to keep in localStorage. Send it in a
   cookie instead (sessionCookie in auth.js builds it) and leave it out of the body.
5. Answer the three questions in api/notes/token-storage.md in your own words.
`,
  hints: [
    'Open src/examples/30-auth/auth-guide.md: it builds sign-up, login, sessions and an ownership check for a different app (a notes service), and decodes a JWT by hand.',
    '1: const salt = crypto.randomBytes(16); const hash = await scrypt(password, salt, 64); store the salt next to the hash. 2: store.update(id, changes, user.id) and store.remove(id, user.id), with user taken from the handler\'s argument. 3: recompute sign(`${header}.${payload}`, secret) and compare it to the third part. 4: the third argument of sendJson is the headers.',
    '1: return [\'scrypt\', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString(\'base64url\'), hash.toString(\'base64url\')].join(\'$\'); then verifyPassword splits on $, re-hashes with the stored salt and parameters, and uses crypto.timingSafeEqual. 4: sendJson(res, 200, { id: user.id, email: user.email }, { \'Set-Cookie\': sessionCookie(token, SESSION_SECONDS) });',
  ],
  checks: [
    {
      name: 'Passwords are salted and hashed',
      run: async ({ projectDir }) => {
        const result = await withApiModules(projectDir, async load => {
          const { hashPassword, verifyPassword } = await load('src/auth.js');
          const password = 'correct horse battery';
          const a = await hashPassword(password);
          const b = await hashPassword(password);
          if (typeof a !== 'string' || a.includes(password)) return 'hashPassword still stores the password itself. Store a hash.';
          if (a === b) return 'Two hashes of the same password are identical: add a random salt, so equal passwords do not stand out.';
          if (!(await verifyPassword(password, a))) return 'verifyPassword should accept the right password.';
          if (await verifyPassword('wrong horse battery', a)) return 'verifyPassword accepted a wrong password.';
          return true;
        });
        if (result !== true) return result;
        return withApi(projectDir, async api => {
          const login = await logIn(api, ALICE);
          if (login.error) return login.error;
          const wrong = await api.request('POST', '/auth/login', { body: { ...ALICE, password: 'not the password' } });
          return wrong.status === 401 || `Logging in with the wrong password should be 401, got ${wrong.status}.`;
        });
      },
    },
    {
      name: 'Users can only change their own tasks',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          const alice = await logIn(api, ALICE);
          const bob = await logIn(api, BOB);
          if (alice.error || bob.error) return alice.error ?? bob.error;
          const task = (await api.request('POST', '/tasks', { body: { title: "Alice's task" }, headers: alice.headers })).json;
          const url = `/tasks/${task?.id}`;
          const peek = await api.request('GET', url, { headers: bob.headers });
          if (peek.status !== 404 && peek.status !== 403) return `Bob could read Alice's task (GET ${url} answered ${peek.status}).`;
          const edit = await api.request('PATCH', url, { body: { title: 'Bob was here' }, headers: bob.headers });
          if (edit.status !== 404 && edit.status !== 403) return `Bob could edit Alice's task: PATCH ${url} answered ${edit.status}. Check ownership in PATCH.`;
          const remove = await api.request('DELETE', url, { headers: bob.headers });
          if (remove.status !== 404 && remove.status !== 403) return `Bob could delete Alice's task: DELETE ${url} answered ${remove.status}. Check ownership in DELETE.`;
          const guest = await api.request('DELETE', url);
          if (guest.status !== 404 && guest.status !== 403) return `A request with no session deleted Alice's task (${guest.status}).`;
          const still = await api.request('GET', url, { headers: alice.headers });
          if (still.json?.title !== "Alice's task") return `Alice's task should be unchanged, got ${still.text}.`;
          const own = await api.request('DELETE', url, { headers: alice.headers });
          return own.status === 204 || `Alice should be able to delete her own task, got ${own.status}.`;
        }),
    },
    {
      name: 'Tokens are verified: signature, algorithm and expiry',
      run: ({ projectDir }) =>
        withApi(
          projectDir,
          async api => {
            const alice = await logIn(api, ALICE);
            const bob = await logIn(api, BOB);
            if (alice.error || bob.error) return alice.error ?? bob.error;
            const me = token => api.request('GET', '/auth/me', { headers: { Authorization: `Bearer ${token}` } });
            const good = await me(makeToken({ sub: alice.id, exp: now() + 600 }));
            if (good.status !== 200 || good.json?.email !== ALICE.email) return `A correctly signed token for Alice should work on GET /auth/me, got ${good.status}: ${good.text}.`;
            const cases = [
              ['a token signed with a different secret', makeToken({ sub: bob.id, exp: now() + 600 }, { secret: 'guessed' })],
              ['a token with "alg": "none" and no signature', makeToken({ sub: bob.id, exp: now() + 600 }, { alg: 'none' })],
              ['a token that expired a minute ago', makeToken({ sub: alice.id, exp: now() - 60 })],
              ['a token with no exp', makeToken({ sub: alice.id })],
            ];
            const [h, , s] = makeToken({ sub: alice.id, exp: now() + 600 }).split('.');
            cases.push(["Alice's token with the payload changed to Bob's id", `${h}.${b64({ sub: bob.id, exp: now() + 600 })}.${s}`]);
            for (const [what, token] of cases) {
              const res = await me(token);
              if (res.status !== 401) return `GET /auth/me with ${what} should be 401, got ${res.status}: ${res.text}.`;
            }
            return true;
          },
          { SESSION_SECRET: SECRET },
        ),
    },
    {
      name: 'The session is an HttpOnly cookie',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          await api.request('POST', '/auth/register', { body: ALICE });
          const res = await api.request('POST', '/auth/login', { body: ALICE });
          if (res.status !== 200) return `Login should be 200, got ${res.status}.`;
          if (res.json && 'token' in res.json) return 'The login response body still contains the token. Anything that can read the response (including injected scripts) can steal it.';
          const cookie = res.headers.get('set-cookie') ?? '';
          if (!/^session=[^;]+/.test(cookie)) return `Send the token in a session cookie: Set-Cookie: session=<token>; ... Got ${JSON.stringify(cookie)}.`;
          for (const [flag, why] of [
            [/;\s*HttpOnly/i, 'HttpOnly (so page scripts cannot read it)'],
            [/;\s*Secure/i, 'Secure (so it is never sent over plain http)'],
            [/;\s*SameSite=(Lax|Strict)/i, 'SameSite=Lax or Strict (so other sites cannot make the browser send it)'],
            [/;\s*(Max-Age=\d+|Expires=)/i, 'Max-Age (so it expires)'],
          ]) {
            if (!flag.test(cookie)) return `The cookie needs ${why}. Got ${cookie}.`;
          }
          const me = await api.request('GET', '/auth/me', { headers: { Cookie: cookie.split(';')[0] } });
          return me.status === 200 || `The cookie should log you in: GET /auth/me answered ${me.status}.`;
        }),
    },
    {
      name: 'token-storage.md explains the choice',
      run: async ({ read }) => {
        const md = await read(NOTES).catch(() => '');
        if (/^\s*TODO\s*$/m.test(md)) return `${NOTES} still has TODO sections.`;
        const sections = md.split(/^## /m).slice(1);
        if (sections.length < 3) return `Keep the three ## sections in ${NOTES}.`;
        for (const section of sections) {
          const [title, ...body] = section.split('\n');
          if (body.join(' ').split(/\s+/).filter(Boolean).length < 25) return `Write a few sentences (25 words or more) under "${title.trim()}".`;
        }
        for (const [term, re] of [['XSS', /XSS|cross-site scripting/i], ['HttpOnly', /HttpOnly/i], ['CSRF', /CSRF|cross-site request forgery/i]]) {
          if (!re.test(md)) return `Your notes should mention ${term}.`;
        }
        return true;
      },
    },
  ],
  takeaway: `
Never store what you can hash, never trust what you did not verify, and check permission on the server
for every request. These rules are simple and old, and breaking them is still how most accounts get
taken over. When you can, use a well-reviewed library or provider for the hard parts, and understand
what it does for you.
`,
};
