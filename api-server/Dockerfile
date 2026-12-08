# The task API as a container image. Build: docker build -t task-api .   Run: docker compose up

# Stage 1 (build): install every dependency and run the tests. If a test fails, the image is not built.
FROM node:22-alpine AS build
WORKDIR /app
# Package files first, on their own: this layer and the npm ci below are reused from the cache until the
# dependencies change, instead of reinstalling everything after every code edit.
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm test

# Stage 2 (runtime): only what the server needs to run. Tests and dev tools stay behind in stage 1.
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/src ./src
COPY --from=build /app/migrations ./migrations
# The database lives in /app/data, which compose mounts as a volume so it survives new containers.
RUN mkdir -p data && chown node:node data
# Run as the unprivileged "node" user from the base image, not root.
USER node
ENV PORT=4000 DB_FILE=/app/data/tasks.db
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://localhost:4000/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
# Exec form (a JSON array): node is process 1 and receives stop signals directly.
CMD ["node", "src/server.js"]
