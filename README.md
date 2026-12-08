# A Better Engineer

Learn the foundations of software engineering by fixing a real app. An MCP server (used from Claude Code, Claude Desktop or any MCP client) introduces a topic, breaks the matching code in a small Stencil app, then checks your fix and gives hints. Everything runs locally, at your own pace.

The current lessons cover front-end foundations (components, props, state, events, forms, CSS, pure functions, data manipulation, debugging, async data and accessibility), language foundations (JavaScript core, TypeScript, numbers, dates and text, regular expressions), code design (object-oriented and functional programming, data structures, error handling), responsive CSS and front-end testing, and engineering practice (code review and documentation), the back end (HTTP, building an API with Node.js, databases and SQL, API design, authentication, web security and Docker), and everyday tools (git, the command line and npm, and the debugger). The tool lessons need git and a terminal. Every lesson comes with a topic intro and a commented worked example. See [docs/LESSON_PLAN.md](docs/LESSON_PLAN.md).

## Repository layout

- `stencil-app/` the working task-board app (the reference solution for every lesson). Lessons never modify it.
- `stencil-app/src/examples/` one commented worked example per lesson. Open http://localhost:3333/examples.html while `npm start` runs.
- `api-server/` the working task API (plain Node.js, no dependencies) used by the back-end lessons. Your copy is `workspace/api/`: run it with `cd api && npm start`. Configuration comes from environment variables or `api/.env` (see `api/.env.example`).
- `mcp-server/` the MCP server and its lessons (`mcp-server/lessons/`).
- `workspace/` your copy of the app, created by the server. Ignored by git.

## Setup

Requires Node.js 22.12 or newer (the testing lesson uses Vitest, which needs it), and git.

```bash
git clone https://github.com/ngoitzsteven/abetterengineer.git
cd abetterengineer
npm run setup
```

### Connect the MCP server

**Claude Code:** open Claude Code in the repo folder. The included `.mcp.json` registers the server; approve it when asked.

**Claude Desktop or another client:** add this to the client's MCP config, using the absolute path of your clone:

```json
{
  "mcpServers": {
    "a-better-engineer": {
      "command": "node",
      "args": ["/absolute/path/to/abetterengineer/mcp-server/src/index.js"]
    }
  }
}
```

## Learning loop

Ask your assistant to use the a-better-engineer tools, or call them directly:

1. `create_project` copies the app to `workspace/`. Then:
   ```bash
   cd workspace && npm install && npm start
   ```
2. `list_lessons` shows the plan and your progress.
3. `learn_topic` with an id or number, for example `1`. Read the introduction: what the topic is, why it matters, an example, key terms and a few questions to think about. No code changes yet.
   Then study the worked example it points to in `src/examples/`.
4. `start_lesson` with the same id. It breaks the related code; fix it in `workspace/` in your own editor.
5. `check_work` tells you what passes and what does not.
6. `get_hint` with `level` 1, 2 or 3 when stuck. `show_solution` to compare after a real attempt.
7. `reset_project` restores the whole app if things get messy.

Tip: ask the assistant for hints and explanations, not for the fix. The point is that you write it.

## Options

- `ABE_PROJECT_DIR` sets a different practice folder (every tool also accepts `projectDir`).
- `ABE_TEMPLATE_DIR` points at a different template app.
- `ABE_API_TEMPLATE_DIR` points at a different template API.

## Development

```bash
npm test                     # every lesson (template passes, broken fails), then the task API tests
ABE_TEST_BUILD=1 npm test    # also compiles each broken version (needs stencil-app installed)
```
