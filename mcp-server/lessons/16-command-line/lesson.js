import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const LAB = 'labs/cli';
const labDir = projectDir => path.join(projectDir, LAB);

const PACKAGE = {
  name: 'cli-lab',
  version: '1.0.0',
  private: true,
  type: 'module',
  scripts: {
    test: 'node --test',
  },
  dependencies: {
    dayjs: '*',
  },
};

const CONFIG = `// Settings for the lab server. They are hard-coded, so every environment
// (your laptop, CI, production) gets the same values.
export function loadConfig() {
  return {
    port: 3000,
    apiUrl: 'http://localhost:4000',
    debug: false,
  };
}
`;

const CONFIG_SOLVED = `// Settings for the lab server, read from environment variables with defaults.
// Pass a different env in tests: loadConfig({ PORT: '8080' }).
export function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT ?? 3000),
    apiUrl: env.API_URL ?? 'http://localhost:4000',
    debug: env.DEBUG === 'true',
  };
}
`;

const SERVER = `import http from 'node:http';
import { loadConfig } from './config.js';

const config = loadConfig();
// TODO: add a /health route
http
  .createServer((req, res) => {
    res.end('cli lab is running');
  })
  .listen(config.port, () => console.log(\`Listening on http://localhost:\${config.port}\`));
`;

const SRC = {
  'src/tasks.js': `// TODO: validate titles
export const createTask = title => ({ title, done: false });

// TODO: support priorities
export const toggle = task => ({ ...task, done: !task.done });
`,
  'src/format.js': `export const label = task => (task.done ? '[x] ' : '[ ] ') + task.title;
// TODO: handle very long titles
`,
  'src/api/client.js': `// TODO: retry failed requests
// TODO: read the base URL from config
export async function getTasks(baseUrl) {
  const res = await fetch(\`\${baseUrl}/tasks\`);
  return res.json();
}
`,
  'src/api/README.md': 'Notes for the API client. TODO: document the error format.\n',
};

const README = `# Command line lab

A tiny Node project for practising the terminal and npm. It is separate from the task board.
Open a terminal in this folder (cd labs/cli) to do the exercises listed by start_lesson.
`;

async function setup(projectDir) {
  const dir = labDir(projectDir);
  await fs.rm(dir, { recursive: true, force: true });
  const files = {
    'README.md': README,
    'package.json': JSON.stringify(PACKAGE, null, 2) + '\n',
    'config.js': CONFIG,
    'server.js': SERVER,
    ...SRC,
  };
  for (const [rel, content] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(dir, rel)), { recursive: true });
    await fs.writeFile(path.join(dir, rel), content);
  }
}

/** Counts lines containing TODO in .js files under src/, like `grep -r TODO src --include=*.js | wc -l`. */
async function countTodos(dir) {
  let count = 0;
  for (const entry of await fs.readdir(dir, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
    const text = await fs.readFile(path.join(entry.parentPath ?? entry.path, entry.name), 'utf8');
    count += text.split('\n').filter(line => line.includes('TODO')).length;
  }
  return count;
}

async function readPackage(projectDir) {
  try {
    return JSON.parse(await fs.readFile(path.join(labDir(projectDir), 'package.json'), 'utf8'));
  } catch (err) {
    throw new Error(`Could not read ${LAB}/package.json (${err.message}). Is it valid JSON? Call start_lesson again to reset the lab.`);
  }
}

async function solve(projectDir) {
  const dir = labDir(projectDir);
  const pkg = await readPackage(projectDir);
  pkg.scripts.start = 'node server.js';
  pkg.dependencies.dayjs = '^1.11.13';
  await fs.writeFile(path.join(dir, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  await fs.writeFile(path.join(dir, 'config.js'), CONFIG_SOLVED);
  await fs.writeFile(path.join(dir, 'todo-count.txt'), `${await countTodos(path.join(dir, 'src'))}\n`);
}

export default {
  id: 'command-line',
  title: 'Command line, npm and the dev environment',
  summary: 'Fix a missing npm script, pin a dependency with semver, read config from environment variables, and count TODOs with grep and a pipe.',
  example: 'src/examples/16-command-line/cheatsheet.md',
  sandbox: LAB,
  concept: `
The terminal and npm are the tools you use to run, build and configure every project.

  - Shell: cd, ls, pwd, cat; pipes (|) send one command's output into the next; > writes it to a file.
    grep searches text, find lists files, wc -l counts lines.
  - npm scripts: "scripts" in package.json. npm start and npm test are shortcuts; others run with npm run <name>.
  - dependencies are needed to run the app; devDependencies only to build and test it.
  - Semantic versioning: MAJOR.MINOR.PATCH. A new major may break you. ^1.2.3 allows 1.x.x (>= 1.2.3),
    ~1.2.3 allows 1.2.x, * allows anything. package-lock.json records the exact versions installed.
  - Environment variables (process.env) configure the same code differently per environment,
    with safe defaults for local development. They are always strings.
`,
  task: `
start_lesson created a small Node project in labs/cli inside your project. cd into it, then:

1. npm start fails with "Missing script: start". Add a start script to package.json that runs server.js with node.
2. dayjs is allowed at any version ("*"), so a future major release could break the app. Change the range so it
   only accepts compatible 1.x versions.
3. config.js hard-codes its settings. Change loadConfig to take an env object (default process.env) and read
   PORT (a number, default 3000), API_URL (default http://localhost:4000) and DEBUG (true only when "true").
4. Count the lines containing TODO in the .js files under src/ (not the .md file) using grep and a pipe, and
   write the number to todo-count.txt with a redirect.

You do not need to run npm install for the checks; try npm start once you have.
`,
  hints: [
    'Open src/examples/16-command-line/cheatsheet.md. It covers pipes and redirects, grep, npm scripts, semver ranges and reading environment variables.',
    '1: "scripts": { "start": "node server.js", ... }. 2: a caret range like "^1.11.13". 3: export function loadConfig(env = process.env) and use ?? for defaults; env values are strings, so convert PORT with Number(). 4: grep -r "TODO" src --include="*.js" | wc -l > todo-count.txt',
    '3: return { port: Number(env.PORT ?? 3000), apiUrl: env.API_URL ?? \'http://localhost:4000\', debug: env.DEBUG === \'true\' };  4: on Windows use Git Bash or WSL, or in PowerShell: (Select-String -Path src\\*.js,src\\api\\*.js -Pattern TODO).Count > todo-count.txt',
  ],
  checks: [
    {
      name: 'npm start runs server.js',
      run: async ({ projectDir }) => {
        const start = (await readPackage(projectDir)).scripts?.start;
        if (!start) return 'package.json has no "start" script yet.';
        return /^node\s+(\.\/)?server\.js$/.test(start.trim()) || `The start script should run "node server.js", it is ${JSON.stringify(start)}.`;
      },
    },
    {
      name: 'dayjs only accepts compatible 1.x versions',
      run: async ({ projectDir }) => {
        const range = (await readPackage(projectDir)).dependencies?.dayjs;
        if (!range) return 'dayjs is missing from dependencies. Keep it there and change only its version range.';
        return /^[\^~]?1\.\d+\.\d+$/.test(range.trim()) || `"${range}" is not a safe 1.x range. Use a caret range such as "^1.11.13".`;
      },
    },
    {
      name: 'loadConfig reads environment variables with defaults',
      run: async ({ projectDir }) => {
        const file = path.join(labDir(projectDir), 'config.js');
        const { loadConfig } = await import(`${pathToFileURL(file).href}?t=${Date.now()}`);
        const json = v => JSON.stringify(v);
        const defaults = loadConfig({});
        if (json(defaults) !== json({ port: 3000, apiUrl: 'http://localhost:4000', debug: false })) return `With no variables set, expected the defaults, got ${json(defaults)}.`;
        const set = loadConfig({ PORT: '8080', API_URL: 'https://api.example.com', DEBUG: 'true' });
        if (set.port !== 8080) return `With PORT="8080", port should be the number 8080, got ${json(set.port)}.`;
        if (set.apiUrl !== 'https://api.example.com') return `With API_URL set, apiUrl should use it, got ${json(set.apiUrl)}.`;
        if (set.debug !== true) return 'With DEBUG="true", debug should be true.';
        return loadConfig({ DEBUG: 'false' }).debug === false || 'With DEBUG="false", debug should be false. Environment variables are strings, and "false" is truthy.';
      },
    },
    {
      name: 'todo-count.txt has the number of TODO lines in src/**/*.js',
      run: async ({ projectDir }) => {
        const dir = labDir(projectDir);
        let text;
        try {
          text = await fs.readFile(path.join(dir, 'todo-count.txt'), 'utf8');
        } catch {
          return 'todo-count.txt does not exist yet. Use > to write the output of your command to it.';
        }
        const expected = await countTodos(path.join(dir, 'src'));
        // Keep only digits: PowerShell's > writes UTF-16, which would otherwise not parse.
        const got = Number(text.replace(/\D/g, '') || NaN);
        if (got === expected + 1) return 'Close: you counted one too many. Only .js files should count, not README.md (try --include).';
        return got === expected || `todo-count.txt says ${JSON.stringify(text.trim())}, expected a single number. Count again: grep each matching line, then pipe to wc -l.`;
      },
    },
  ],
  setup,
  solve,
  solution: `
\`\`\`sh
cd labs/cli

# 1 and 2: edit package.json
#   "scripts": { "test": "node --test", "start": "node server.js" },
#   "dependencies": { "dayjs": "^1.11.13" }

# 4: count TODO lines in .js files under src
grep -r "TODO" src --include="*.js" | wc -l > todo-count.txt
\`\`\`

config.js:

\`\`\`js
${CONFIG_SOLVED}\`\`\`
`,
  takeaway: `
Scripts make a project runnable with one command, semver ranges and lockfiles make installs reproducible,
and environment variables let one build run anywhere (this is the "config" rule of the twelve-factor app).
Small shell pipelines like grep | wc answer questions about a codebase in seconds. You will use all of these
in every back-end and CI lesson that follows.
`,
};
