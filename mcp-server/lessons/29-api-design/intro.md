# API design and input validation

## What it is
API design is deciding the contract between your server and everyone who calls it: the URLs and methods, the shape of requests and responses, the errors, how big lists are split into pages, and how the contract changes over time without breaking anyone. **Input validation** is the server's half of that contract: checking every value that arrives against a precise description (a **schema**) before using it.

## Why it matters
You can fix a bug in your code in an afternoon, but you cannot fix the apps, scripts and partners that already depend on your API's behaviour. A loose API that accepts bad input fills the database with data every later feature has to handle. Inconsistent errors make every client write fragile special cases. An endpoint that returns everything works until the table has a million rows. Most security holes start as input nobody validated.

## A small example
```http
GET /bookings?limit=2

HTTP/1.1 200 OK
Link: </bookings?limit=2&cursor=aWQ6MTI>; rel="next"

[{ "id": 11, "room": "A" }, { "id": 12, "room": "B" }]
```
```http
POST /bookings   { "room": "", "people": 40 }

HTTP/1.1 400 Bad Request
{ "error": { "message": "Invalid booking",
             "details": [{ "field": "room", "message": "must not be empty" },
                         { "field": "people", "message": "must be at most 12" }] } }
```
The full worked example is in `src/examples/29-api-design/api-contract.md`.

## Key terms
- **Contract**: everything a client can observe and rely on: fields, types, status codes, ordering, limits.
- **Schema validation**: describing allowed input as data (types, lengths, enums, required fields) and checking it in one place.
- **Error envelope**: one consistent JSON shape for every error.
- **Pagination**: returning a bounded page plus a way to get the next one. **Offset** (`?page=3`) or **cursor** (`?cursor=...`).
- **Opaque cursor**: a token the client passes back without reading it, so the server can change what is inside.
- **Breaking change**: removing or renaming a field, changing a type or meaning, or adding a new required input.
- **Deprecation**: keeping an old field or endpoint working while telling clients to move off it.
- **Versioning**: `/v2/...` or a header, for changes that cannot be made compatible.
- **OpenAPI**: a standard, machine-readable description of an HTTP API, used for docs, client generation and tests.

## Check your understanding
1. Why reject an unknown field like `"titel"` instead of ignoring it?
2. A client reads page 1 with `?offset=0&limit=10`, then someone deletes a task on page 1. What goes wrong with page 2?
3. Which of these break clients: adding a response field, adding a required request field, renaming a field, adding an enum value?
4. Why should validation errors list every problem instead of the first one?

## Further reading
- Zalando RESTful API guidelines https://opensource.zalando.com/restful-api-guidelines/
- Google API design guide https://cloud.google.com/apis/design
- RFC 9457: Problem Details for HTTP APIs https://www.rfc-editor.org/rfc/rfc9457
- OpenAPI specification https://spec.openapis.org/oas/latest.html
- Slack engineering: Evolving API pagination at Slack https://slack.engineering/evolving-api-pagination-at-slack/
