# Worked example: accounts for a notes service

A small notes API, different from the task API, built step by step with `node:crypto` only.

## 1. Storing passwords

```js
import crypto from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(crypto.scrypt);

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);                 // new for every password
  const hash = await scrypt(password, salt, 64);       // slow on purpose
  return `scrypt$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

async function verifyPassword(password, stored) {
  const [, salt, hash] = stored.split('$');
  const expected = Buffer.from(hash, 'base64url');
  const actual = await scrypt(password, Buffer.from(salt, 'base64url'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}
```

What each piece defends against, if the database leaks:

| Stored | Attacker's work |
|---|---|
| `hunter2` | None. Every password is visible, and people reuse passwords on other sites. |
| `sha256(password)` | Look up common passwords in a precomputed table: seconds. Equal passwords share a hash. |
| `sha256(salt + password)` | Tables are useless, but a GPU tries billions of SHA-256 guesses per second. |
| `scrypt(password, salt)` | Each guess costs milliseconds and memory. Weak passwords still fall; good ones survive. |

`timingSafeEqual` compares in constant time. A normal `===` stops at the first different byte, and
that tiny timing difference can be measured to guess a value byte by byte.

## 2. Sign up and log in

```js
router.add('POST', '/signup', async ({ req, res }) => {
  const { email, password } = validate(credentials, await readJson(req), ['email', 'password']);
  const id = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
    .run(email, await hashPassword(password)).lastInsertRowid;
  sendJson(res, 201, { id, email });
});

router.add('POST', '/login', async ({ req, res }) => {
  const { email, password } = validate(credentials, await readJson(req), ['email', 'password']);
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw new HttpError(401, 'Wrong email or password');
  }
  const token = signToken({ sub: user.id }, SECRET, 3600);
  res.setHeader('Set-Cookie', `session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=3600`);
  sendJson(res, 200, { id: user.id, email: user.email });
});
```

One message for both failures: "no account with that email" would tell an attacker which emails are
registered.

## 3. Sessions: two designs

**Server-side session**: a random id in the cookie, and a `sessions` table mapping id to user and
expiry. Logging out deletes the row, so the session dies at once. Every request costs a lookup.

**Signed token (JWT)**: the user id and expiry are in the token, signed with a secret. No lookup is
needed, which suits many servers. But the server cannot "forget" a token: logout only deletes the
cookie, and a stolen token works until `exp`. Keep lifetimes short and pair them with a refresh step
if you need long logins.

## 4. A JWT by hand

```js
const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjIsImV4cCI6MTc5OTk5OTk5OX0.lG8...';
const [header, payload, signature] = token.split('.');
JSON.parse(Buffer.from(header, 'base64url'));   // { alg: 'HS256', typ: 'JWT' }
JSON.parse(Buffer.from(payload, 'base64url'));  // { sub: 2, exp: 1799999999 }
```

Anyone can decode it: never put secrets in a payload. Verification is what makes it trustworthy:

```js
function verifyToken(token, secret) {
  const [header, payload, signature] = token.split('.');
  const { alg } = JSON.parse(Buffer.from(header, 'base64url'));
  if (alg !== 'HS256') return null;                                   // reject "none" and surprises
  const expected = crypto.createHmac('sha256', secret).update(`${header}.${payload}`).digest('base64url');
  if (signature.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  const claims = JSON.parse(Buffer.from(payload, 'base64url'));
  if (!(claims.exp > Date.now() / 1000)) return null;                  // missing or past: reject
  return claims;
}
```

Real attacks on JWTs have used every missing line: `"alg": "none"` tokens with no signature,
libraries that only decoded, and tokens with no expiry that worked forever. In production, use a
maintained library (`jose`) and still pin the algorithm.

## 5. Authorization on every request

```js
// Wrong: authenticated, but not authorized. Any logged-in user can delete any note.
router.add('DELETE', '/notes/:id', ({ params, user }) => {
  db.prepare('DELETE FROM notes WHERE id = ?').run(params.id);
});

// Right: the owner is part of the query.
router.add('DELETE', '/notes/:id', ({ res, params, user }) => {
  const { changes } = db.prepare('DELETE FROM notes WHERE id = ? AND owner_id = ?').run(params.id, user.id);
  if (changes === 0) throw new HttpError(404, 'Note not found');
  sendJson(res, 204);
});
```

This bug has a name, IDOR (insecure direct object reference): ids are easy to guess, so "only my app
shows the delete button for my notes" protects nothing. Putting the owner in the query, rather than
checking after loading, also makes it hard to forget in one place.

Roles add a second question:

```js
function requireRole(user, role) {
  if (!user.roles.includes(role)) throw new HttpError(403, `Requires the ${role} role`);
}
router.add('GET', '/admin/users', ({ res, user }) => {
  requireRole(user, 'admin');
  sendJson(res, 200, db.prepare('SELECT id, email FROM users').all());
});
```

## 6. Where the token lives

| | localStorage + `Authorization` header | `HttpOnly` cookie |
|---|---|---|
| Readable by page JavaScript | Yes: one XSS bug leaks it | No |
| Sent automatically by the browser | No | Yes: needs `SameSite` (and CSRF care) |
| Works for scripts and mobile apps | Yes | Awkward |

Browsers: prefer an `HttpOnly; Secure; SameSite=Lax` cookie. Scripts and other servers: send the
token in an `Authorization: Bearer` header. The task API accepts both.

## 7. Logging in with someone else: OAuth and OpenID Connect

"Log in with GitHub" sends the user to GitHub, which asks them to approve, then redirects back with
a one-time code. Your server exchanges the code (with its client secret) for tokens, and the ID token
says who the user is. You never see their GitHub password, and you get account security (2FA,
recovery) for free. Use a library or an identity provider (Auth0, Clerk, Keycloak, Cognito): the
protocol has many details where a mistake becomes a vulnerability.
