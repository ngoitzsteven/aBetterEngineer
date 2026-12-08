# Containers with Docker

## What it is
A **container** runs an application in its own isolated filesystem, network and process space, while sharing the host's kernel. It starts from an **image**: a read-only bundle of everything the app needs (a slim Linux userland, Node.js, your dependencies and your code), built from a recipe called a **Dockerfile**. **docker compose** runs several containers together, such as an API and its database, from one file.

## Why it matters
"It works on my machine" usually means a different Node version, a missing system library, or an environment variable nobody wrote down. An image fixes all of that: the same image runs on your laptop, in CI and in production. Containers are how most back-end services are deployed today, from a single server to Kubernetes, and reading and writing a Dockerfile is an everyday skill.

## A small example
```dockerfile
FROM node:22-alpine          # base image, pinned to a version
WORKDIR /app
COPY package*.json ./        # dependency files first: cached until they change
RUN npm ci
COPY . .                     # then the code, which changes all the time
USER node                    # not root
EXPOSE 3000
CMD ["node", "server.js"]
```
```
docker build -t hello .
docker run --rm -p 3000:3000 -e GREETING=hi hello
```
The full worked example is in `src/examples/32-docker/docker-guide.md`.

## Key terms
- **Image / container**: the recipe's result (read-only, shareable) / a running instance of it (disposable).
- **Layer and build cache**: each Dockerfile step is a layer; unchanged steps are reused, but a change invalidates every later step.
- **Multi-stage build**: several `FROM` stages in one Dockerfile; the final image copies only what it needs from earlier ones.
- **.dockerignore**: files never sent to the build, like `node_modules`, `.env` and `.git`.
- **Port publishing**: `-p 4000:4000` maps a port on your machine to one in the container.
- **Volume**: storage that outlives containers. Without one, data written inside a container is lost when it is removed.
- **Environment variables**: how configuration and secrets reach a container at run time.
- **Registry**: where images are pushed and pulled (Docker Hub, GitHub Container Registry, a cloud provider's).

## Check your understanding
1. Why does copying `package.json` before the rest of the code make builds faster?
2. What is in the final image of a multi-stage build, and what is left behind?
3. You remove and recreate a container and the database is empty. Why, and what fixes it?
4. Why is `ENV SESSION_SECRET=...` in a Dockerfile a leak, even if the repository is private?

## Further reading
- Docker: Get started https://docs.docker.com/get-started/
- Docker: Building best practices https://docs.docker.com/build/building/best-practices/
- Docker: Multi-stage builds https://docs.docker.com/build/building/multi-stage/
- Docker Compose overview https://docs.docker.com/compose/
- Node.js Docker best practices https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md
