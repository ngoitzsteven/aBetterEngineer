# How the web works: HTTP, DNS and TLS

## What it is
When you type a URL or your code calls `fetch`, a chain of steps runs. **DNS** turns the host name (`api.example.com`) into an IP address. The client opens a **TCP** connection to that address, and for `https` a **TLS** handshake proves the server's identity with a certificate and agrees on encryption keys. Then the client sends an **HTTP request** (method, path, headers, maybe a body) and the server answers with an **HTTP response** (status code, headers, maybe a body).

## Why it matters
Every front end, back end, mobile app and integration talks over HTTP. Most "the API is broken" bugs are really HTTP details: a wrong status code that makes the client think an error succeeded, a missing CORS header that makes the browser block a perfectly good response, a retried POST that creates duplicates, or a cache serving stale data. Knowing the protocol lets you read what actually happened instead of guessing.

## A small example
```
$ curl -i http://localhost:4000/tasks/9999
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8
Content-Length: 41

{"error":{"message":"Task 9999 not found"}}
```
The first line is the status. Then come headers, a blank line, and the body. A client checks `404` before it ever reads the body. The full worked example is in `src/examples/26-http/request-walkthrough.md`.

## Key terms
- **Method**: what the request wants. GET reads, POST creates, PUT replaces, PATCH changes part, DELETE removes.
- **Status code**: 2xx success, 3xx redirect, 4xx the client made a mistake, 5xx the server failed.
- **Header**: a `Name: value` line of metadata, like `Content-Type`, `Location`, `Cache-Control` or `Authorization`.
- **Idempotent**: repeating the request has the same effect as sending it once. GET, PUT and DELETE are; POST is not.
- **Stateless**: each request carries everything the server needs; cookies or tokens carry who you are.
- **Origin and CORS**: an origin is scheme + host + port. Browsers block a page from reading another origin's responses unless that server sends `Access-Control-Allow-*` headers.
- **Preflight**: an `OPTIONS` request the browser sends first to ask if a cross-origin request is allowed.
- **TLS certificate**: a signed statement that a public key belongs to a domain, so the client knows it is talking to the real server.

## Check your understanding
1. What happens, step by step, between typing a URL and seeing the response?
2. Why is it a bug to answer "not found" with status 200?
3. A phone loses signal after sending a POST. Is it safe to send it again? What about a PUT?
4. Your fetch works in curl but fails in the browser with a CORS error. Which side needs to change, and why?

## Further reading
- MDN: An overview of HTTP https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview
- MDN: HTTP response status codes https://developer.mozilla.org/en-US/docs/Web/HTTP/Status
- MDN: Cross-Origin Resource Sharing (CORS) https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
- How DNS works (comic) https://howdns.works/
- Julia Evans: HTTP zine https://wizardzines.com/zines/http/
