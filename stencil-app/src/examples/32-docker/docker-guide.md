# Worked example: containerizing a URL shortener

A small Node app, different from the task API: an HTTP server (`server.js`) that stores short links in
Postgres, uses the `pg` package, and has tests. We take its Dockerfile from naive to good, one problem
at a time.

## 1. The naive version

```dockerfile
FROM node
WORKDIR /app
COPY . .
RUN npm install
CMD ["npm", "start"]
```

It runs, but:

- `FROM node` means "latest": a new major version can arrive without anyone changing the file.
- `COPY . .` first means every code change invalidates the next step, so `npm install` runs again
  on every build. With 300 dependencies that is minutes each time.
- Your local `node_modules`, `.env` and `.git` go into the image.
- Dev dependencies, tests and build tools ship to production: a bigger image with more to attack.
- It runs as root, so a bug that lets someone run commands gives them root in the container.
- `npm start` puts npm between Docker and node. npm does not forward SIGTERM, so `docker stop` waits
  10 seconds and then kills the process, mid-request.

## 2. How the layer cache works

Each instruction makes a layer. On rebuild, Docker reuses a layer if the instruction and its inputs
(for `COPY`, the files' contents) are unchanged. The first changed step, and everything after it,
runs again.

```
COPY package.json package-lock.json ./   <- unchanged: cached
RUN npm ci                                <- cached (seconds saved: all of them)
COPY . .                                  <- server.js changed: runs
RUN npm test                              <- runs
```

So: things that rarely change go first, things that change all the time go last. `npm ci` (instead
of `npm install`) installs exactly what the lockfile says, and fails if `package.json` and the
lockfile disagree: the same dependencies every build.

## 3. The good version

```dockerfile
# ---- build: everything needed to build and test ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm test

# ---- runtime: only what runs ----
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/server.js /app/db.js ./
USER node
EXPOSE 8080
CMD ["node", "server.js"]
```

The final image never contains the tests, the dev dependencies (test runners, linters, TypeScript),
or anything else from the build stage that is not copied out with `COPY --from=build`. For a
TypeScript app the build stage would also run `tsc`, and only the compiled `dist/` is copied over.

`.dockerignore`, next to the Dockerfile:

```
node_modules
.env
.git
coverage
*.log
```

## 4. Configuration and secrets

The image is the same everywhere. What differs (database URL, secrets, log level) comes in at run time:

```
docker run -p 8080:8080 -e DATABASE_URL=postgres://... -e SESSION_SECRET=... shortener
```

Never `ENV SESSION_SECRET=...` or `COPY .env` in a Dockerfile: anyone who can pull the image can read
every layer (`docker history`, or just unpack it), and a deleted file still exists in the layer that
added it.

## 5. Compose: the app and its database

```yaml
services:
  app:
    build: .
    ports:
      - "8080:8080"
    environment:
      DATABASE_URL: postgres://app:${DB_PASSWORD}@db:5432/shortener   # "db" is the service name
      SESSION_SECRET: ${SESSION_SECRET:?Set SESSION_SECRET in .env}
    depends_on:
      db:
        condition: service_healthy

  db:
    image: postgres:17-alpine
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: ${DB_PASSWORD:?Set DB_PASSWORD in .env}
      POSTGRES_DB: shortener
    volumes:
      - db-data:/var/lib/postgresql/data      # the data outlives the container
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "app"]
      interval: 5s

volumes:
  db-data:
```

```
docker compose up --build      # build and start both, with logs
docker compose up -d           # in the background
docker compose logs -f app     # follow one service's logs
docker compose down            # stop and remove containers (the volume stays)
docker compose down -v         # ...and delete the volume too: the data is gone
```

Compose creates a private network where services find each other by name (`db`), so the database
port does not need publishing to your machine at all. `${VAR}` values come from your shell or a `.env`
file next to `compose.yaml`; `${VAR:?message}` stops with that message when it is missing.

The task API uses SQLite, a file rather than a server, so its compose file has one service and a
volume for the file. Moving it to Postgres would add a `db` service like the one above.

## 6. Smaller and safer

- `-alpine` and `-slim` bases are a fraction of the full image's size. "Distroless" images go further
  and have no shell at all.
- `USER node` runs as an unprivileged user; the official Node images create it for you.
- `docker scout cves shortener` (or Trivy) lists known vulnerabilities in the image's packages.
- Rebuild regularly so base-image security fixes reach you.
- `HEALTHCHECK` (or the platform's health checks) lets Docker or the orchestrator restart a container
  that is running but not answering.
