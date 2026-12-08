# Worked example: designing a room-booking API

A different API from the task API, designed from scratch, to show each decision in the lesson.

## 1. Resources and routes

```
GET    /rooms                      list rooms
GET    /bookings?roomId=&from=     list bookings, filtered and paginated
POST   /bookings                   create a booking         -> 201 + Location
GET    /bookings/:id               one booking               -> 404 if missing
PATCH  /bookings/:id               change some fields
DELETE /bookings/:id               cancel                    -> 204
```

Nouns in the path, verbs in the method. Plural collections. Filters, sorting and paging in the query
string, never in the body of a GET.

## 2. The schema is the single source of truth

```js
const bookingSchema = {
  room:   { type: 'string', trim: true, minLength: 1, maxLength: 20 },
  people: { type: 'integer', min: 1, max: 12 },
  start:  { type: 'string', pattern: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z$/ },
  notes:  { type: 'string', maxLength: 500 },
};
```

A small generic validator walks it:

```js
function validate(schema, body, required = []) {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'Body must be a JSON object');
  }
  const problems = [];
  const value = {};
  for (const [field, input] of Object.entries(body)) {
    const rule = schema[field];
    if (!rule) { problems.push({ field, message: 'is not a known field' }); continue; }
    const result = check(rule, input);              // { value } or { error }
    if (result.error) problems.push({ field, message: result.error });
    else value[field] = result.value;
  }
  for (const field of required) {
    if (body[field] === undefined) problems.push({ field, message: 'is required' });
  }
  if (problems.length) throw new HttpError(400, 'Invalid booking', problems);
  return value;                                     // cleaned: trimmed, no unknown fields
}
```

Why it pays off:

- Every rule is in one place, readable by humans and easy to turn into documentation.
- Unknown fields fail loudly. Without that, a client that sends `"peple": 4` gets a booking with no
  head count and no error, and nobody notices for weeks.
- All problems come back together, so a form can mark every bad field at once.
- The handler receives clean data and never re-checks it.

In a real project you would use a library for this (Zod, Ajv with JSON Schema, Joi, Valibot). They
work the same way: a schema, a parse step, and a list of issues.

## 3. One error shape

```json
{ "error": { "message": "Invalid booking", "details": [{ "field": "people", "message": "must be at most 12" }] } }
```

Every error uses it: 400, 404, 405, 409, 500. A client writes one function:

```js
async function call(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const { error } = await res.json();
    throw Object.assign(new Error(error.message), { status: res.status, details: error.details });
  }
  return res.status === 204 ? undefined : res.json();
}
```

If one endpoint answered `"Not found"` as text and another `{ "msg": ... }`, that function would crash
on exactly the responses that most need handling. RFC 9457 ("problem details") is a standard version
of this idea, with `type`, `title`, `status` and `detail` fields.

## 4. Pagination: why cursors

Offset pagination: `?offset=20&limit=10` means "skip 20 rows".

```
page 1: offset 0   -> bookings 1..10
(booking 3 is cancelled)
page 2: offset 10  -> bookings 12..21     booking 11 is never shown
```

Every row shifted left by one, so the client skipped one. New rows shift the other way and repeat
one. Big offsets are also slow: the database still reads the skipped rows.

Cursor (keyset) pagination: "give me 10 after the last one I saw".

```js
const encode = id => Buffer.from(`id:${id}`).toString('base64url');   // "aWQ6MTA"
const decode = cursor => Number(/^id:(\d+)$/.exec(Buffer.from(cursor, 'base64url').toString())?.[1]);

// SELECT ... WHERE id > ? ORDER BY id LIMIT ?   (ask for limit + 1 to know if there is more)
const rows = db.prepare('SELECT * FROM bookings WHERE id > ? ORDER BY id LIMIT ?').all(afterId, limit + 1);
const page = rows.slice(0, limit);
if (rows.length > limit) res.setHeader('Link', `</bookings?limit=${limit}&cursor=${encode(page.at(-1).id)}>; rel="next"`);
```

- Deleting or adding rows never makes a client skip or repeat one.
- `WHERE id > ?` uses the primary key index, so page 1,000 is as fast as page 1.
- The cursor is **opaque**: clients must not build or parse it. That leaves you free to change what
  is inside (for example, sort by start time and encode `start,id`).
- Always cap `limit` (here 1 to 100) and have a default, so no request can ask for a million rows.
- The `Link` header (RFC 8288) is used by GitHub's API. Putting `nextCursor` in a JSON envelope
  (`{ "items": [...], "nextCursor": "..." }`) is just as common. Pick one and use it everywhere.

## 5. Changing the contract without breaking anyone

| Change | Safe? |
|---|---|
| Add an optional request field | Yes |
| Add a response field | Yes, if clients ignore fields they do not know (they should) |
| Add a new endpoint | Yes |
| Rename or remove a field | No |
| Make an optional field required | No |
| Change a type (`"12"` to `12`) or meaning (minutes to seconds) | No |
| Tighten validation | Careful: requests that worked yesterday start failing |

Renaming `size` to `people`, safely:

1. Accept both in requests: copy `size` to `people` if only `size` was sent, and reject a request that
   sends both with different values.
2. Send both in responses.
3. Mark `size` as deprecated in the docs, and optionally send a `Deprecation` header.
4. Watch the logs until no client sends or relies on `size`, then remove it, or leave it until `/v2`.

```js
const present = booking => ({ ...booking, size: booking.people });   // deprecated alias
```

## 6. Write it down: OpenAPI

```yaml
openapi: 3.1.0
info: { title: Room bookings, version: 1.2.0 }
paths:
  /bookings:
    get:
      parameters:
        - { name: limit, in: query, schema: { type: integer, minimum: 1, maximum: 100, default: 50 } }
        - { name: cursor, in: query, schema: { type: string } }
      responses:
        '200':
          description: A page of bookings. A Link header with rel="next" is sent when there are more.
          content:
            application/json:
              schema: { type: array, items: { $ref: '#/components/schemas/Booking' } }
components:
  schemas:
    Booking:
      type: object
      required: [id, room, people, start]
      properties:
        id: { type: integer }
        room: { type: string, maxLength: 20 }
        people: { type: integer, minimum: 1, maximum: 12 }
        size: { type: integer, deprecated: true, description: Old name of people. }
```

Tools turn this into interactive docs (Swagger UI, Redoc), typed clients, and contract tests that fail
when the code and the description disagree.
