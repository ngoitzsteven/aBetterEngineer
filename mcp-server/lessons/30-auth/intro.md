# Authentication and authorization

## What it is
**Authentication** proves who someone is: a password, a code from an app, a passkey, or a login through another provider. **Authorization** decides what that person may do: read this task, delete that one, open the admin page. After logging in, the server hands the browser a **session**, either a random id it looks up in a table, or a **signed token** such as a JWT, so the user does not send their password with every request.

## Why it matters
Broken access control is first on the OWASP Top 10 list of web application risks. The classic bugs are simple: passwords stored in a way that a leak exposes them, an endpoint that deletes "task 42" without asking whose task 42 is, a token the server never really checks, or a session that any injected script can read. Each one turns a small bug into every user's data being exposed.

## A small example
```js
// Authentication: who is this?
const user = await usersByEmail.get(email);
if (!user || !(await verifyPassword(password, user.passwordHash))) {
  throw new HttpError(401, 'Wrong email or password');     // same message either way
}

// Authorization: may they do this? Asked on every request, on the server.
const note = db.prepare('SELECT * FROM notes WHERE id = ? AND owner_id = ?').get(noteId, user.id);
if (!note) throw new HttpError(404, 'Note not found');      // someone else's note looks missing
```
The full worked example is in `src/examples/30-auth/auth-guide.md`.

## Key terms
- **401 vs 403**: 401 Unauthorized means "we do not know who you are"; 403 Forbidden means "we know, and you may not".
- **Password hash**: a slow one-way function (scrypt, bcrypt, argon2) of the password and a **salt**, a random value stored next to it.
- **Session**: how the server remembers a login. Server-side (an id in a table) or a self-contained signed token.
- **JWT**: `header.payload.signature`, base64url-encoded. Readable by anyone; trustworthy only after checking the signature and `exp`.
- **Cookie attributes**: `HttpOnly` (scripts cannot read it), `Secure` (https only), `SameSite` (not sent from other sites), `Max-Age`.
- **XSS and CSRF**: injected scripts running on your page / other sites making the browser send requests to yours.
- **Role-based vs ownership-based access**: "admins may" vs "the owner may". Real apps need both.
- **OAuth 2 / OpenID Connect**: protocols for "log in with Google" and for letting apps act on a user's behalf.

## Check your understanding
1. Why is a fast hash like SHA-256 a bad choice for passwords, even with a salt?
2. A JWT payload says `"role": "admin"`. When can the server believe it?
3. Why should "no such email" and "wrong password" give the same error?
4. Logging out deletes the cookie. Why does a stolen JWT keep working anyway, and what limits the damage?

## Further reading
- OWASP Authentication cheat sheet https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP Password storage cheat sheet https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- MDN: Using HTTP cookies https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies
- jwt.io introduction https://jwt.io/introduction
- OWASP Top 10: Broken access control https://owasp.org/Top10/A01_2021-Broken_Access_Control/
