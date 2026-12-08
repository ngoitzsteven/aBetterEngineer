# Where should the session token live?

## localStorage, sent in an Authorization header
Any JavaScript running on the page can read localStorage. If the site ever has an XSS bug (a task
title rendered as HTML, a compromised npm package, a malicious browser extension script), that script
can read the token and send it to an attacker, who can then use the account from anywhere until the
token expires. The token outlives the page, and there is no way to hide it from scripts.

## An HttpOnly cookie
The browser stores the cookie and attaches it to requests by itself, but page JavaScript cannot read
it (document.cookie does not show it). An XSS bug can still act as the user while the page is open,
but it cannot steal the token and use it later or elsewhere. Secure keeps it off plain http, and
Max-Age makes it expire.

## What SameSite protects against
Because the browser attaches cookies automatically, another site could make the user's browser send
a request to our API with the cookie attached (cross-site request forgery, CSRF). SameSite=Lax tells
the browser not to send the cookie on requests started by other sites (except top-level GET
navigations), which blocks most CSRF. Changes must therefore never be made by GET requests.
