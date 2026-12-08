# Lesson plan

Every lesson follows the same loop:

1. **Learn.** `learn_topic` introduces the topic before any code changes: what it is, why it matters, a small standalone example, key terms, questions to think about, and links for further reading.
2. **Break.** `start_lesson` recaps the concept and breaks or removes code in your project (`workspace/`). Only that lesson's files change, and they are reset first, so lessons can be done in any order.
3. **Fix.** You fix it in your editor, with `npm start` running so you see the effect live.
4. **Check.** `check_work` runs the lesson's checks plus a Stencil build, then tells you what is still wrong or why the lesson matters.
5. **Study the worked example.** Every lesson has a small, commented example in `src/examples/` that shows the same concept in a different setting (open `examples.html` in the dev server to see them running). Intros, `start_lesson` and hints point to it. Lessons never change these files.
6. **Stuck?** `get_hint` (levels 1 to 3, from nudge to near-answer), then `show_solution` to compare.

The back-end lessons (26 onward) use `api/`, a small task API next to the app (copied from `api-server/`). It is plain Node.js with no dependencies: `node:http`, `node:sqlite` and `node:test`. `check_work` starts the student's API in a child process on a free port with an in-memory database and calls it over real HTTP (`withApi` in `mcp-server/src/api-runner.js`), so a crash in their code cannot take down the MCP server. Lessons that test the store or schema directly use `withApiModules`, which imports a fresh copy of `api/src` and `api/migrations`. The schema lives in numbered files in `api/migrations/`. Requests without a session act as a built-in guest user, so lessons before authentication need no login.

Back-end broken files are generated, not hand-edited: each lesson's `breaks.txt` lists edits to `api-server/`, and `node scripts/make-broken.js` (in `mcp-server/`) rewrites the `broken/api/...` files. Run it after changing `api-server/`; `npm test` fails if a broken file is out of date.

The practice project is a small task board: `task-board` (owns state, loads data), `task-form` (input) and `task-item` (one row), plus pure logic in `src/utils/` (`tasks.ts`, `stats.ts`, and one helper module per foundations lesson) and a fetch wrapper in `src/services/api.ts`.

| # | Lesson (id) | Concept | What gets broken | You implement |
|---|---|---|---|---|
| 1 | Components and props (`props`) | One-way data flow, `@Prop` | `task-item` ignores its input and shows placeholder text | `@Prop() task`, render title, done state, priority, unique ids |
| 2 | State and immutability (`state`) | `@State`, re-render on assignment, immutable updates | `tasks` is a plain field; handlers use `push` and mutate objects | `@State`, new arrays via spread and `toggleTask` |
| 3 | Events: child to parent (`events`) | `@Event`, `@Listen`, data down / events up | Checkbox emits nothing; board does not listen | Emit `taskToggled`, handle it in the board |
| 4 | Forms and user input (`forms`) | Controlled inputs, `preventDefault`, validation | Input not bound, page reloads, empty titles accepted | `onInput`, submit handler, trim and error message, reset |
| 5 | Styling (`styling`) | Shadow DOM, `:host`, flexbox, CSS custom properties | Layout and state styles removed | Flex rows, done styling, `--muted-color` across the shadow boundary |
| 6 | Pure functions (`logic`) | Separating logic from UI, no mutation | `filterTasks` and `countRemaining` throw "not implemented" | Both functions, tested against sample data |
| 7 | Data manipulation (`data`) | map, filter, reduce, group by, aggregate, sort, reshape | `summarize`, `groupByPriority`, `openByPriority` in `src/utils/stats.ts` throw "not implemented" | Counts and percentage, grouping with reduce, a filter-group-sort-map chain |
| 8 | Debugging from a bug report (`debugging`) | Reproduce, narrow down, root cause | `sortTasks` sorts backwards and in place | A non-mutating, correct sort |
| 9 | Async data and errors (`async`) | `fetch`, `async/await`, `response.ok`, loading and error states | `loadTasks` returns nothing; board has no error handling | Real fetch with status check; try / catch / finally |
| 10 | Accessibility (`accessibility`) | Semantic HTML, labels, buttons, landmarks, ARIA | Clickable divs and spans, placeholder instead of label, no headings | Buttons, `<label>`, `<main>`, `<h1>`, `<nav>`, `aria-pressed`, `role="alert"` |
| 11 | JavaScript core (`js-core`) | Block scope, closures, `this`, shallow vs deep copy, truthiness | `src/utils/board-helpers.ts`: `var` in a loop, a detached method, a spread copy, `if (!priority)` | `let`, an arrow callback, `structuredClone`, a null/undefined check |
| 12 | TypeScript fundamentals (`typescript`) | Literal unions, `unknown` vs `any`, narrowing, type guards, strict null checks | `src/utils/validate.ts` uses `any`, trusts JSON and ignores `undefined` | `1 \| 2 \| 3`, `isTask` type guard, `parseTasks`, safe `find`; the file must compile with `strict: true` |
| 13 | Numbers, dates and text (`numbers-dates-text`) | Floating point and cents, UTC vs calendar dates, graphemes, locale-aware sorting | `src/utils/format.ts`: float money, a due date that shifts a day, `slice` through an emoji, default `sort` | Integer cents with `Intl.NumberFormat`, UTC formatting, `Intl.Segmenter`, `localeCompare` |
| 14 | Regular expressions (`regex`) | Classes, quantifiers, anchors, named groups, `g` flag, greedy vs lazy, ReDoS | `src/utils/parse-title.ts`: one tag only, no anchors, greedy `.+`, a nested quantifier that hangs | `matchAll` and named groups, `^...$`, `.+?`, a linear-time pattern |
| 15 | Git and collaboration (`git`) | Staging, merging and conflicts, reset vs revert, reflog, bisect | A practice repo in `labs/git` with an unmerged conflicting branch, a mixed "WIP" commit, a deleted branch and a bad commit in history | Resolve the merge, split the commit, recover with reflog, bisect, tag and revert |
| 16 | Command line and npm (`command-line`) | Shell, pipes and redirects, grep, npm scripts, semver, environment variables | A Node project in `labs/cli` with no start script, `"dayjs": "*"`, hard-coded config and TODOs to count | `start` script, a `^1.x` range, `loadConfig(env)` with defaults, `grep ... \| wc -l > todo-count.txt` |
| 17 | Using a debugger (`debugger`) | Breakpoints, conditional breakpoints, call stack, stepping, debugging tests | A Node script in `labs/debugger` whose report shows NaN and 0 overdue, and a failing unit test | Find each cause with the debugger, then fix `parseMinutes`, `isOverdue` and `formatDuration` |
| 18 | Object-oriented programming (`oop`) | Encapsulation, `#private`, interfaces, polymorphism, Liskov, composition over inheritance | `src/utils/task-store.ts` and `task-kinds.ts`: a leaky repository, no shared storage interface, a subclass that mutates input, a deep class hierarchy | `#tasks` with copies, `TaskStorage` interface, a contract-keeping subclass, composed task parts |
| 19 | Functional programming (`functional`) | Higher-order functions, one-pass `reduce`, deep immutability, `pipe`, currying, pure core | `src/utils/pipeline.ts`: loops and counters, a mutating `addTag`, missing `pipe`/`paginate`, `Date.now()` inside | `reduce`, nested copies, a pipeline, injected `now`/`makeId` |
| 20 | Data structures (`data-structures`) | Array vs Map vs Set, stacks, trees from flat lists, Big O | `src/utils/collections.ts`: array scans, duplicate tags, no redo, a flat-only tree | `Map` index, `Set`, two-stack undo/redo, O(n) `buildTree` |
| 21 | Error handling (`error-handling`) | Never swallow, Error classes with `cause`, Result types, boundary validation | `src/utils/errors.ts`: empty `catch {}`, a thrown string, a throwing parser, a trusting file loader | Wrapped errors, `ApiError`, `Result` returns, a validating `loadTasksFile` |
| 22 | Responsive layout and modern CSS (`responsive-css`) | Mobile first, CSS Grid, media queries, specificity, design tokens and dark mode | `board-columns.css` (the overview under the board): fixed 960px layout, a max-width query, `!important` and long selectors, hard-coded colours | A token-based, mobile-first grid with flat selectors and `prefers-color-scheme: dark` |
| 23 | Front-end testing (`testing`) | Vitest, arrange/act/assert, edge cases, behaviour vs snapshots, fake timers, mocked fetch | Four `*.test.ts` files: one empty test, snapshot-only tests, a real-clock test, a real-fetch test | Tests that pass on the real code and catch every planted bug (mutation testing) |
| 24 | Code review (`code-review`) | What to look for, actionable comments, blocker vs nit, small PRs, PR descriptions | A practice folder `labs/review` with a PR containing 5 planted bugs, vague comments, a 2,000-line mixed change and an undescribed diff | `review.md` (graded by file and line), `better-comments.md`, `split.md`, `pr-description.md` |
| 25 | Writing documentation (`documentation`) | READMEs, TSDoc, why-comments, ADRs, writing for your audience | `src/utils/tasks.ts` loses its doc comments; `labs/docs` has a README missing a step, a decision to record and comments that repeat the code | TSDoc with `@param`/`@returns`/`@example`, a working README with configuration, an ADR, why-comments |
| 26 | How the web works (`http`) | DNS, TCP, TLS, requests and responses, status codes, headers, idempotency, CORS and preflights, curl | `api/src/app.js` answers errors with 200, has no CORS and makes PUT create duplicates; `api/notes/curl.md` is empty | 404 and 405 with Allow, CORS for the front end, idempotent PUT, an annotated `curl -i` exchange |
| 27 | Build an API with Node.js (`node-api`) | `node:http`, routing, reading the body stream, validation, error-handling middleware, config from env | `api/src/app.js` loses GET /tasks/:id, POST answers 200 with no body, errors crash the process; `api/src/http.js` parses JSON unprotected | The route, 201 with the task and Location, 400 for malformed JSON, one catch that keeps the server alive |
| 28 | Databases and SQL (`databases`) | Tables, keys, constraints, join tables, JOIN and GROUP BY, N+1 queries, transactions, indexes and EXPLAIN, migrations | `api/migrations/002-lists-and-tags.sql` has no constraints, `api/src/db.js` never turns on foreign keys, `api/src/store.js` loads tags with one query per task and moves tasks without a transaction; the index migration is removed | UNIQUE, composite PRIMARY KEY, foreign keys with CASCADE, `PRAGMA foreign_keys`, a batched tags query, a transaction, `003-index-tasks-by-list.sql` |
| 29 | API design and input validation (`api-design`) | Schema validation, one error shape, cursor pagination, backwards-compatible changes, OpenAPI | `api/src/validate.js` only checks types and ignores unknown fields; `api/src/app.js` sends errors in three shapes, returns every task, and dropped the old `done` field | A full schema validator, `sendError` everywhere, `limit` and `cursor` with a `Link` header, `done` accepted and returned alongside `completed` |
| 30 | Authentication and authorization (`auth`) | Password hashing, sessions and JWTs, ownership checks, HttpOnly/Secure/SameSite cookies, OAuth overview | `api/src/auth.js` stores plain passwords and decodes tokens without verifying them; `api/src/app.js` lets anyone PATCH or DELETE any task and returns the token in the body; `api/notes/token-storage.md` is empty | scrypt with a salt, `user.id` passed to the store, signature/alg/exp checks, a session cookie, written reasoning |
| 31 | Web security fundamentals (`security`) | SQL injection, XSS and CSP, CSRF, secrets in the environment, rate limiting, security headers, `npm audit` | `api/src/store.js` pastes search text into SQL, `api/src/pages.js` renders titles as HTML with no CSP, `api/src/config.js` hardcodes the session secret and `api/.gitignore` lacks `.env`, login has no rate limit | A LIKE parameter with escaped wildcards, `escapeHtml` and `PAGE_CSP`, `SESSION_SECRET` required in production, 429 with Retry-After after 5 failures |
| 32 | Containers with Docker (`docker`) | Images, layers and caching, multi-stage builds, `.dockerignore`, non-root users, volumes, docker compose | `api/Dockerfile` is one stage that copies everything before `npm install` and runs as root via `npm start`; `api/.dockerignore` only has `node_modules`; `api/compose.yaml` has no volume and a hardcoded secret | A build stage running tests, `npm ci` after copying package files, `USER node`, exec-form `CMD`, full `.dockerignore`, a named volume and `${SESSION_SECRET}` (checks read the files; Docker is optional) |

## How checks work

- Component and CSS lessons read your source (comments are ignored) and look for the structure the concept requires.
- Logic and async lessons import your TypeScript and call it with sample data, with `fetch` faked, so they test behaviour rather than exact code.
- When `node_modules` is installed in the project, `check_work` also runs `stencil build`, so type errors fail the check.

## Adding a lesson

Create `mcp-server/lessons/NN-id/` with:

- `intro.md`: the topic introduction shown by `learn_topic` (what it is, why it matters, a small example that is not the lesson's answer, key terms, check-your-understanding questions, further reading).
- A worked example under `stencil-app/src/examples/NN-id/`.
- `lesson.js` exporting `{ id, title, summary, example, concept, task, hints[], checks[], takeaway }`. A check is `{ name, run(ctx) }` that returns `true` or a string saying what is wrong. `ctx` has `read`, `src` (comments stripped), `method(file, name)` and `importTs(file)`.
- `broken/` holding the broken files at the same paths as in `stencil-app/` (or under `api/` for back-end lessons, at the same paths as in `api-server/`).

The testing lesson grades the student's tests instead of their code: `check_work` copies the project's sources into `.abe/mutants/`, plants one bug per copy (the `MUTANTS` list in its `lesson.js`), and runs Vitest once over all copies. Tests must pass on the real code and fail on every mutant.

Tooling lessons (git, command line, debugger) work in a practice folder instead of the task board. Their `lesson.js` adds `sandbox` (for example `labs/git`), `setup(projectDir)` to create it when the lesson starts, `solve(projectDir)` to do the exercise for the tests, and `solution` text for `show_solution`. They need no `broken/` folder.

`npm test` verifies that the working app passes every check and each broken version fails at least one. For sandbox lessons it checks that a fresh lab fails and a solved lab passes. `ABE_TEST_BUILD=1 npm test` also compiles every broken version.

Lessons 11 onward follow the roadmap in issue #30, in its order.

## Next

Roadmap step 4 (back end) is complete. Later back-end lessons (testing an API, caching, logging, real-time) build on the same `api/` app.
