# Web security fundamentals

## What it is
Web security is keeping an application doing only what it is meant to, for only the people it is meant for, even when someone sends it input designed to break it. The **OWASP Top 10** lists the most common ways web apps fail: broken access control, injection, cross-site scripting, leaked secrets, missing limits, vulnerable dependencies and a few more. Most of them come down to one idea: data from outside is treated as code, or trusted more than it should be.

## Why it matters
Security bugs are usually small, ordinary mistakes: a string concatenated into SQL, a value put into HTML without escaping, a key committed "just for now". They are found by automated scanners within hours of going online. The damage is rarely limited to one feature: one injection can read every table, one XSS can act as every user who views a page, and one leaked key can be used until someone notices.

## A small example
```js
// Injection: the user's text becomes SQL.
db.prepare(`SELECT * FROM posts WHERE author = '${name}'`).all();
//   name = "x' OR '1'='1"  ->  every post, from every author

// Fixed: the text is a parameter. The database never parses it as SQL.
db.prepare('SELECT * FROM posts WHERE author = ?').all(name);

// XSS: the user's text becomes HTML.
html = `<h1>${post.title}</h1>`;              // title = "<img src=x onerror=stealCookies()>"
html = `<h1>${escapeHtml(post.title)}</h1>`;  // shown as text: &lt;img ...&gt;
```
The full worked example is in `src/examples/31-security/security-guide.md`.

## Key terms
- **Injection**: input that changes the structure of a query or command. Fixed with parameters, never by "cleaning" strings.
- **XSS (cross-site scripting)**: input that runs as script in other users' browsers. Fixed by escaping on output, plus a CSP.
- **Content-Security-Policy (CSP)**: a header listing where scripts, styles and images may come from; the browser blocks the rest.
- **CSRF (cross-site request forgery)**: another site makes the browser send a request with your cookies. Fixed by SameSite cookies and CSRF tokens.
- **Secret**: anything that grants access (API keys, signing secrets, database passwords). Lives in the environment, never in git.
- **Rate limiting**: capping attempts per user, IP or key in a time window. 429 Too Many Requests with Retry-After.
- **Defense in depth**: several independent layers, so one mistake is not enough for an attack to succeed.
- **Supply chain**: the packages you install are code you run. `npm audit` reports known vulnerabilities.

## Check your understanding
1. Why is "remove quotes from the input" a worse fix for SQL injection than a parameter?
2. A page escapes HTML correctly. What does a Content-Security-Policy add?
3. A secret was committed and then deleted in the next commit. Is it safe now? What should you do?
4. Rate limiting by IP address alone, and by account alone: what attack does each miss?

## Further reading
- OWASP Top 10 https://owasp.org/Top10/
- OWASP Cheat Sheet Series https://cheatsheetseries.owasp.org/
- PortSwigger Web Security Academy (free labs) https://portswigger.net/web-security
- MDN: Content Security Policy https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP
- npm docs: npm audit https://docs.npmjs.com/cli/commands/npm-audit
