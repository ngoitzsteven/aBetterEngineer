# Worked example: one request, from URL to response

This follows a single call from the task board to the task API:

```js
await fetch('http://localhost:4000/tasks', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: 'Learn HTTP' }),
});
```

## 1. DNS: name to address

`localhost` is special and always means this machine (127.0.0.1 or ::1). For a real name like
`api.example.com`, the computer asks a DNS resolver, which asks the root servers, then the `.com`
servers, then example.com's own name servers, and caches the answer for the record's TTL.

```
$ dig +short api.example.com
93.184.215.14
```

When "the site is down" for some people but not others, a stale or wrong DNS record is a common cause.

## 2. TCP and TLS: a connection you can trust

The client opens a TCP connection to the IP address and port (80 for http, 443 for https, 4000 here).
For https, a TLS handshake follows: the server sends its certificate, the client checks that a trusted
authority signed it for this exact host name, and both sides agree on keys. After that, everything,
including the path and headers, is encrypted. Only the host name and IP are visible on the network.

Our local API uses plain http because traffic never leaves the machine. Anything on the internet
should use https.

## 3. The browser asks first: the CORS preflight

The page was served from `http://localhost:3333`. The API is `http://localhost:4000`. Different port
means different **origin**, and a JSON POST is not a "simple" request, so before sending it the browser
sends a preflight:

```
OPTIONS /tasks HTTP/1.1
Origin: http://localhost:3333
Access-Control-Request-Method: POST
Access-Control-Request-Headers: content-type
```

The API must answer:

```
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: http://localhost:3333     <- this origin may read responses
Vary: Origin                                         <- caches: the answer depends on Origin
Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE
Access-Control-Allow-Headers: Content-Type
Access-Control-Max-Age: 600                          <- remember this answer for 10 minutes
```

If any of these is missing, the browser never sends the POST and the console shows a CORS error.
curl does not do CORS, which is why "it works in curl" proves nothing here. CORS protects users'
browsers, not your server: it is not a security control for the API.

## 4. The request

```
POST /tasks HTTP/1.1
Host: localhost:4000
Origin: http://localhost:3333
Content-Type: application/json
Content-Length: 22

{"title":"Learn HTTP"}
```

Method, path and version; headers; a blank line; the body. `Content-Type` tells the server how to read
the body. `Content-Length` says how many bytes it is.

## 5. The response

```
HTTP/1.1 201 Created
Access-Control-Allow-Origin: http://localhost:3333
Vary: Origin
Content-Type: application/json; charset=utf-8
Location: /tasks/4
Date: Tue, 08 Dec 2026 10:00:00 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Content-Length: 94

{"id":4,"title":"Learn HTTP","completed":false,"priority":2,"listId":1,"tags":[],"done":false}
```

- `201 Created`, not `200 OK`: something new exists now.
- `Location` says where: a client can GET `/tasks/4` later without guessing.
- `Connection: keep-alive` means the TCP connection stays open for the next request, which saves
  another handshake.

## Picking status codes

| Situation | Status |
|---|---|
| Read worked | 200 OK |
| Created something | 201 Created + Location |
| Worked, nothing to send back (DELETE) | 204 No Content |
| Body is not valid JSON, or fails validation | 400 Bad Request |
| Not logged in / not allowed | 401 Unauthorized / 403 Forbidden |
| No such resource or path | 404 Not Found |
| Path exists, but not with this method | 405 Method Not Allowed + Allow header |
| Bug or outage on the server | 500 Internal Server Error |

The rule: the status code must tell the truth. Retry logic, monitoring, caches and `response.ok` in
`fetch` all read the status, not your JSON.

## Idempotency: what a retry does

The network drops the response to a request. Did it arrive? The client cannot know, so it retries.

- `POST /tasks` twice: two tasks. Not idempotent.
- `PUT /tasks/42` twice with the same body: task 42 exists with that content, either way. Idempotent.
- `DELETE /tasks/42` twice: gone either way (the second answers 404, but the state is the same).

So an API should make PUT "create or replace at this id", never "create another one". In our API,
`store.put(id, task)` returns `{ task, created }` so the route can answer 201 the first time and 200
after.

## Seeing it yourself

```
curl -i http://localhost:4000/tasks                    # -i prints status line and headers
curl -i -X OPTIONS http://localhost:4000/tasks -H "Origin: http://localhost:3333"
curl -v https://example.com                            # -v also shows DNS, TLS and the raw request
```

In the browser, open DevTools, Network tab, click a request, and look at Headers. The preflight shows
up as its own OPTIONS row.
