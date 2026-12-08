import crypto from 'node:crypto';
import { startApi, withApi } from '../../src/api-runner.js';

const SECRET = 'abe-check-secret';
const ALICE = { email: 'alice@example.com', password: 'alice password 1' };
const BOB = { email: 'bob@example.com', password: 'bob password 22' };
const INJECTION = "zzz' OR owner_id <> 0 OR title = '";

function makeToken(payload) {
  const b64 = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const data = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}`;
  return `${data}.${crypto.createHmac('sha256', SECRET).update(data).digest('base64url')}`;
}

export default {
  id: 'security',
  title: 'Web security fundamentals',
  summary: 'Stop SQL injection in search, escape HTML to stop XSS, move a committed secret into the environment, and rate-limit logins.',
  example: 'src/examples/31-security/security-guide.md',
  concept: `
Most real attacks use a short list of mistakes (the OWASP Top 10). The common thread: data from a user
ends up treated as code, or the server trusts more than it should.

  - Injection: user text pasted into SQL (or a shell command) can change what it does. Always send values
    as parameters (? placeholders); the database then treats them as data, whatever they contain.
  - Cross-site scripting (XSS): user text pasted into HTML can become a <script> or an onerror handler that
    runs in other users' browsers. Escape on output (< becomes &lt;), and add a Content-Security-Policy.
  - CSRF: another site makes the browser send a request with your cookies. SameSite cookies and never
    changing data on GET stop most of it.
  - Secrets (keys, passwords, signing secrets) never go in code or git: anyone with the repository has
    them forever. Read them from the environment, keep a .env file out of git, and rotate a leaked one.
  - Brute force: without a limit, a script can try thousands of passwords a minute. Rate-limit logins.
  - Dependencies are code you run too: npm audit lists packages with known vulnerabilities.
`,
  task: `
The task API has new features, each with a security hole. Work in api/.

1. SQL injection: GET /tasks?q=text searches titles, but store.list in api/src/store.js pastes q into the
   SQL. Try it: curl "http://localhost:4000/tasks?q=zzz'%20OR%20owner_id%20%3C%3E%200%20OR%20title%20%3D%20'"
   shows every user's tasks. Use a ? parameter, and escape % and _ so "50%" finds "50%" and not "500".
2. XSS: GET /tasks/:id/print renders a printable HTML page. Create a task titled
   <img src=x onerror=alert(1)> and open its print page in a browser. Escape every user value in
   api/src/pages.js (escapeHtml is already there), and send the PAGE_CSP Content-Security-Policy header in
   the print route in api/src/app.js.
3. Secrets: api/src/config.js has the session signing secret written in the code, so anyone who can read
   the repository can sign a token for any user. Read SESSION_SECRET from the environment, refuse to start in
   production (NODE_ENV=production) without it, and add .env to api/.gitignore. Copy .env.example to .env
   for local use.
4. Brute force: POST /auth/login accepts unlimited guesses. Use the limiter in app.js (createRateLimiter is
   already created as loginLimiter): after 5 failures for an address and email, answer 429 with a
   Retry-After header until the window ends.
`,
  hints: [
    'Open src/examples/31-security/security-guide.md: it attacks and fixes a small blog API the same four ways, and covers CSRF, security headers and npm audit.',
    '1: where.push("title LIKE ? ESCAPE \'\\\\\'") and params.push(...) with the escaped text between % signs. 2: ${escapeHtml(task.title)} wherever a value goes into HTML. 3: let sessionSecret = env.SESSION_SECRET; then decide what to do when it is missing. 4: build a key from req.socket.remoteAddress and the email; check loginLimiter.retryAfter(key) first, call loginLimiter.fail(key) on a wrong password and loginLimiter.reset(key) on success.',
    '1: params.push(`%${q.replace(/[\\\\%_]/g, char => `\\\\${char}`)}%`); 3: if (!sessionSecret) { if (production) throw new Error(\'SESSION_SECRET must be set\'); sessionSecret = crypto.randomUUID(); } 4: if (wait > 0) { res.setHeader(\'Retry-After\', String(wait)); throw new HttpError(429, \'Too many failed logins\'); }',
  ],
  checks: [
    {
      name: 'Search cannot be injected',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          await api.request('POST', '/auth/register', { body: ALICE });
          const login = await api.request('POST', '/auth/login', { body: ALICE });
          const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0];
          await api.request('POST', '/tasks', { body: { title: "Alice's secret plan" }, headers: { Cookie: cookie } });
          for (const title of ["Call O'Brien", '50% done', '500 apples']) await api.request('POST', '/tasks', { body: { title } });
          const search = async q => api.request('GET', `/tasks?q=${encodeURIComponent(q)}`);

          const attack = await search(INJECTION);
          if (attack.status === 200 && (attack.json ?? []).some(t => /secret plan/.test(t.title)))
            return `Searching for ${JSON.stringify(INJECTION)} returned Alice's private task: the search text became part of the SQL. Use a ? parameter.`;
          if (attack.status !== 200) return `Searching for text with quotes should still work (200), got ${attack.status}.`;
          const quote = await search("O'Brien");
          if (quote.status !== 200 || (quote.json ?? []).map(t => t.title).join() !== "Call O'Brien") return `Searching for O'Brien should find "Call O'Brien", got ${quote.status}: ${quote.text}.`;
          const percent = await search('50%');
          const titles = (percent.json ?? []).map(t => t.title);
          return titles.join() === '50% done' || `Searching for "50%" should only find "50% done", got ${JSON.stringify(titles)}. Escape % and _ (they are LIKE wildcards).`;
        }),
    },
    {
      name: 'The print page escapes user input',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          const task = (await api.request('POST', '/tasks', { body: { title: '<img src=x onerror=alert(1)>', tags: ['<script>x</script>'] } })).json;
          const res = await api.request('GET', `/tasks/${task?.id}/print`);
          if (res.status !== 200) return `GET /tasks/${task?.id}/print should be 200, got ${res.status}.`;
          if (res.text.includes('<img src=x')) return 'The title went into the page as HTML: <img src=x onerror=...> would run script. Escape it with escapeHtml.';
          if (res.text.includes('<script>x')) return 'A tag went into the page as HTML. Escape the tags too.';
          if (!res.text.includes('&lt;img src=x onerror=alert(1)&gt;')) return 'The title should still be shown, as text: &lt;img src=x ...&gt;.';
          const csp = res.headers.get('content-security-policy') ?? '';
          return /default-src 'none'|script-src/.test(csp) || `Send a Content-Security-Policy that blocks scripts (PAGE_CSP). Got ${JSON.stringify(csp)}.`;
        }),
    },
    {
      name: 'The session secret comes from the environment',
      run: async ({ projectDir, read }) => {
        const used = await withApi(
          projectDir,
          async api => {
            await api.request('POST', '/auth/register', { body: ALICE });
            const me = await api.request('GET', '/auth/me', { headers: { Authorization: `Bearer ${makeToken({ sub: 2, exp: Math.floor(Date.now() / 1000) + 600 })}` } });
            return me.status === 200 || 'With SESSION_SECRET set, tokens signed with it should be accepted. The API still uses a secret written in the code.';
          },
          { SESSION_SECRET: SECRET },
        );
        if (used !== true) return used;
        try {
          const api = await startApi(projectDir, { NODE_ENV: 'production', SESSION_SECRET: '' });
          api.stop();
          return 'In production (NODE_ENV=production) the API started without SESSION_SECRET. It should refuse, so a missing secret is noticed at once.';
        } catch {
          // Refusing to start is what we want.
        }
        const ignore = await read('api/.gitignore').catch(() => '');
        if (!ignore.split('\n').some(line => line.trim() === '.env')) return 'Add .env to api/.gitignore so the real secrets are never committed.';
        const example = await read('api/.env.example').catch(() => '');
        return /SESSION_SECRET/.test(example) || 'api/.env.example should list SESSION_SECRET (without a real value), so others know to set it.';
      },
    },
    {
      name: 'Logins are rate limited',
      run: ({ projectDir }) =>
        withApi(projectDir, async api => {
          await api.request('POST', '/auth/register', { body: ALICE });
          await api.request('POST', '/auth/register', { body: BOB });
          for (let i = 1; i <= 5; i++) {
            const res = await api.request('POST', '/auth/login', { body: { ...ALICE, password: `guess number ${i}` } });
            if (res.status !== 401) return `Wrong password attempt ${i} should be 401, got ${res.status}.`;
          }
          const blocked = await api.request('POST', '/auth/login', { body: ALICE });
          if (blocked.status !== 429) return `After 5 wrong passwords, the next login for that account should be 429 Too Many Requests, got ${blocked.status}.`;
          if (!(Number(blocked.headers.get('retry-after')) > 0)) return 'A 429 should say when to try again: a Retry-After header in seconds.';
          const other = await api.request('POST', '/auth/login', { body: BOB });
          return other.status === 200 || `Bob's login should not be blocked by guesses at Alice's account, got ${other.status}.`;
        }),
    },
  ],
  takeaway: `
Treat everything from outside as data, never as code: parameters for SQL, escaping for HTML, a policy
for the browser. Keep secrets out of the repository, assume passwords will be guessed, and keep
dependencies patched. None of this is exotic, and together it closes most of the doors attackers
actually use.
`,
};
