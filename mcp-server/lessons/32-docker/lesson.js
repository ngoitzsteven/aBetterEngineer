// Docker may not be installed (or running) where check_work runs, so these checks read the files
// instead of building them. The task tells students how to try the real thing.

/** Parses a Dockerfile into stages: [{ from, name, steps: [{ op, args }] }]. */
function parseDockerfile(text) {
  const stages = [];
  const joined = text
    .split('\n')
    .filter(line => !/^\s*#/.test(line))
    .join('\n')
    .replace(/\\\n/g, ' ');
  for (const line of joined.split('\n')) {
    const m = /^\s*([A-Za-z]+)\s+(.*)$/.exec(line);
    if (!m) continue;
    const op = m[1].toUpperCase();
    const args = m[2].trim();
    if (op === 'FROM') {
      const [image, as, name] = args.split(/\s+/);
      stages.push({ from: image, name: /^as$/i.test(as ?? '') ? name : undefined, steps: [] });
    } else if (stages.length) {
      stages.at(-1).steps.push({ op, args });
    }
  }
  return stages;
}

const isInstall = step => step.op === 'RUN' && /\bnpm\s+(ci|install|i)\b/.test(step.args);
const copiesEverything = step => step.op === 'COPY' && !/--from/.test(step.args) && /(^|\s)\.\s+\.\/?$/.test(step.args);
const copiesPackageFiles = step => step.op === 'COPY' && /package(\*|-lock)?\.json/.test(step.args);

const read = async (ctx, file) => ctx.read(file).catch(() => '');

export default {
  id: 'docker',
  title: 'Containers with Docker',
  summary: 'Write a multi-stage Dockerfile that caches dependencies and runs as a non-root user, keep secrets and data out of the image, and run the API with a volume using docker compose.',
  example: 'src/examples/32-docker/docker-guide.md',
  concept: `
A container image packages your app with everything it needs to run: the OS files, Node.js, your
dependencies and your code. A container is a running instance of an image. The same image runs the same
way on your laptop, in CI and in production, which is why most services are deployed this way.

  - A Dockerfile is a list of steps. Each step makes a cached layer; when a step's inputs change, that
    step and every step after it run again. Order steps from least to most often changed.
  - Multi-stage builds: build and test in one stage, then copy only what is needed into a small final
    image. Compilers, tests and dev dependencies never ship.
  - A container's own files disappear with it. Data that must survive goes in a volume.
  - Configuration and secrets come in as environment variables at run time, never baked into the image.
  - Run as a non-root user, and keep the image small: less to download, less to attack.
  - docker compose describes several containers (an API, a database, a cache) and their ports, volumes
    and settings in one file.
`,
  task: `
The api/ folder has a Dockerfile, .dockerignore and compose.yaml. They work, badly. Fix them.
(If you have Docker, try it as you go: cd api, then docker compose up --build. The checks read the files,
so Docker is not required.)

1. Multi-stage: the Dockerfile ships everything from one stage. Add a build stage (FROM node:22-alpine AS
   build) that installs all dependencies and runs npm test, and a final stage that copies only src/ and
   migrations/ from it (COPY --from=build) and installs production dependencies with npm ci --omit=dev.
2. Layer caching: COPY . . comes before npm install, so every code edit reinstalls every dependency. In each
   stage, copy package.json and package-lock.json first, run npm ci (reproducible, from the lockfile), and
   only then copy the rest.
3. Runtime: the final stage should set NODE_ENV=production, run as the node user (USER node) instead of
   root, EXPOSE 4000, and start with CMD ["node", "src/server.js"] in exec form (so the server, not npm,
   receives stop signals). Make sure the node user can write /app/data.
4. .dockerignore only lists node_modules, so your .env (with its secrets), your local database and .git go
   into the build. Exclude data, .env and .git too.
5. compose.yaml: every new container starts with an empty database, because nothing keeps /app/data. Mount a
   named volume there (and declare it under volumes:). Also, the session secret is written in the file: take
   it from the environment with \${SESSION_SECRET} instead (compose reads it from .env).
`,
  hints: [
    'Open src/examples/32-docker/docker-guide.md: it containerizes a different Node app step by step, shows how the layer cache behaves, and adds a Postgres database with compose.',
    'Stage 1: FROM node:22-alpine AS build, WORKDIR /app, COPY package.json package-lock.json ./, RUN npm ci, COPY . ., RUN npm test. Stage 2: FROM node:22-alpine, the same COPY of package files, RUN npm ci --omit=dev, then COPY --from=build /app/src ./src. Compose: volumes: - task-data:/app/data under the service, and a top-level volumes: with task-data: under it.',
    'Before USER node: RUN mkdir -p data && chown node:node data. In compose: SESSION_SECRET: ${SESSION_SECRET:?Set SESSION_SECRET in .env} fails with a clear message when it is missing.',
  ],
  checks: [
    {
      name: 'The Dockerfile is multi-stage',
      run: async ctx => {
        const stages = parseDockerfile(await read(ctx, 'api/Dockerfile'));
        if (stages.length < 2) return `The Dockerfile has ${stages.length} stage(s). Add a build stage (FROM ... AS build) and a final stage.`;
        if (!stages.slice(0, -1).some(s => s.name)) return 'Name the build stage (FROM node:22-alpine AS build) so the final stage can copy from it.';
        if (!stages.slice(0, -1).some(s => s.steps.some(step => step.op === 'RUN' && /npm\s+(run\s+)?test/.test(step.args)))) return 'Run the tests (RUN npm test) in the build stage, so a broken build never becomes an image.';
        const final = stages.at(-1);
        if (!final.steps.some(step => step.op === 'COPY' && /--from=/.test(step.args))) return 'The final stage should COPY --from=build only what it needs (src and migrations).';
        if (final.steps.some(copiesEverything)) return 'The final stage still copies the whole folder (COPY . .). Copy only src and migrations from the build stage.';
        if (!final.steps.some(step => isInstall(step) && /--omit=dev|--production/.test(step.args))) return 'Install only production dependencies in the final stage: RUN npm ci --omit=dev.';
        for (const stage of stages) {
          if (!/:[\w.-]+/.test(stage.from) || /:latest$/.test(stage.from)) return `Pin the base image to a version (like node:22-alpine), not "${stage.from}": latest changes under you.`;
        }
        return true;
      },
    },
    {
      name: 'Dependencies are installed before the code is copied',
      run: async ctx => {
        const stages = parseDockerfile(await read(ctx, 'api/Dockerfile'));
        for (const [i, stage] of stages.entries()) {
          const install = stage.steps.findIndex(isInstall);
          if (install === -1) continue;
          const label = stage.name ? `stage "${stage.name}"` : `stage ${i + 1}`;
          if (!/\bnpm\s+ci\b/.test(stage.steps[install].args)) return `In ${label}, use npm ci: it installs exactly what package-lock.json says, every time.`;
          const packages = stage.steps.findIndex(copiesPackageFiles);
          if (packages === -1 || packages > install) return `In ${label}, COPY package.json and package-lock.json before running npm ci.`;
          const everything = stage.steps.findIndex(copiesEverything);
          if (everything !== -1 && everything < install) return `In ${label}, COPY . . comes before npm ci, so any code change reinstalls every dependency. Move it after.`;
        }
        return stages.some(s => s.steps.some(isInstall)) || 'Install the dependencies with RUN npm ci.';
      },
    },
    {
      name: 'The image runs as a non-root user with the right settings',
      run: async ctx => {
        const final = parseDockerfile(await read(ctx, 'api/Dockerfile')).at(-1);
        if (!final) return 'The Dockerfile has no FROM line.';
        const steps = final.steps;
        const user = steps.findLast(step => step.op === 'USER');
        if (!user || /^(root|0)(:|$)/.test(user.args)) return 'The final stage runs as root. Add USER node (the base image already has that user).';
        if (!steps.some(step => step.op === 'ENV' && /NODE_ENV[= ]production/.test(step.args))) return 'Set ENV NODE_ENV=production in the final stage.';
        if (!steps.some(step => step.op === 'EXPOSE' && /\b4000\b/.test(step.args))) return 'Document the port with EXPOSE 4000.';
        const cmd = steps.findLast(step => step.op === 'CMD');
        if (!cmd) return 'Add a CMD that starts the server.';
        if (!/^\[/.test(cmd.args)) return 'Use the exec form, CMD ["node", "src/server.js"], so node gets stop signals instead of a shell.';
        if (/npm/.test(cmd.args)) return 'Start node directly (CMD ["node", "src/server.js"]), not through npm: npm does not pass stop signals on, so the container takes 10 seconds to stop and is killed.';
        const writable = steps.some(step => step.op === 'RUN' && /chown[^&]*node[^&]*data|mkdir[^&]*data[^]*chown/.test(step.args));
        return writable || 'The node user cannot write /app/data, so the database cannot be created. Add RUN mkdir -p data && chown node:node data before USER node.';
      },
    },
    {
      name: '.dockerignore keeps secrets and local files out',
      run: async ctx => {
        const lines = (await read(ctx, 'api/.dockerignore'))
          .split('\n')
          .map(line => line.trim().replace(/^\/|\/$/g, ''))
          .filter(line => line && !line.startsWith('#'));
        for (const [entry, why] of [
          ['.env', 'your secrets would be copied into the image, and anyone who pulls it can read them'],
          ['data', 'your local database would be baked into the image'],
          ['.git', 'the whole history would be sent to every build'],
          ['node_modules', 'local packages (maybe built for another OS) would overwrite the ones npm ci installs'],
        ]) {
          if (!lines.includes(entry)) return `Add ${entry} to api/.dockerignore: otherwise ${why}.`;
        }
        return true;
      },
    },
    {
      name: 'compose keeps the data and reads the secret from the environment',
      run: async ctx => {
        const yaml = await read(ctx, 'api/compose.yaml');
        if (!/^services:/m.test(yaml)) return 'api/compose.yaml should have a services: section.';
        if (!/["']?4000:4000["']?/.test(yaml)) return 'Publish the port: ports: - "4000:4000".';
        const mount = /^\s+-\s*["']?([\w.-]+):\/app\/data\/?["']?\s*$/m.exec(yaml);
        if (!mount) return 'Mount a volume at /app/data (volumes: - task-data:/app/data), or every new container starts with an empty database.';
        if (/^[./~]/.test(mount[1])) return 'Use a named volume (task-data:/app/data), managed by Docker, rather than a folder path.';
        const topLevel = /^volumes:\s*\n((?:[ \t]+.*\n?)*)/m.exec(yaml);
        if (!topLevel || !new RegExp(`^\\s+${mount[1]}:`, 'm').test(topLevel[1])) return `Declare the named volume at the top level: volumes:, then ${mount[1]}: under it.`;
        const secret = /SESSION_SECRET\s*[:=]\s*(.*)$/m.exec(yaml);
        if (secret && !/^\$\{SESSION_SECRET/.test(secret[1].trim().replace(/^["']/, ''))) return 'SESSION_SECRET is written in compose.yaml. Use ${SESSION_SECRET} so it comes from your environment or .env.';
        return Boolean(secret) || 'Pass SESSION_SECRET to the container (environment: SESSION_SECRET: ${SESSION_SECRET}): production mode refuses to start without it.';
      },
    },
  ],
  takeaway: `
A good image is small, reproducible, cached well, runs as an ordinary user, and contains no secrets or
data. Configuration arrives from outside, and state lives in volumes or managed databases. Get those right
and the same image runs on any machine, which is the whole point of containers.
`,
};
