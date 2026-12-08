# One request, explained

Start the API (npm start in api/), then in another terminal:

```sh
curl -i -X POST http://localhost:4000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title": "Learn HTTP", "priority": 1}'
```

Output:

```
HTTP/1.1 201 Created
Content-Type: application/json; charset=utf-8
Location: /tasks/4
Date: Tue, 08 Dec 2026 01:54:03 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

{"id":4,"title":"Learn HTTP","completed":false,"priority":1,"listId":1,"tags":[],"done":false}
```

What each part means:

- `-i` shows the response status line and headers, not just the body. `-X POST` sets the method.
- Request header `Content-Type: application/json` tells the server how to read the body sent with `-d`.
- `HTTP/1.1 201 Created`: the protocol version and the status. 201 means a new resource was created.
- `Content-Type: application/json; charset=utf-8`: the response body is JSON, encoded as UTF-8.
- `Location: /tasks/4`: where the new task lives, so the client can GET it later.
- `Date`: when the server sent the response.
- `Connection: keep-alive` and `Keep-Alive: timeout=5`: the TCP connection stays open for 5 seconds so the next request can reuse it.
- `Transfer-Encoding: chunked`: the body is sent in pieces instead of with a Content-Length up front.
- The blank line ends the headers; the body follows.
