# Command line, npm and the dev environment

## What it is
The command line (terminal, shell) is a text interface to your computer: you type a command, it runs a program and prints the result. Developers use it to run projects, install packages, search code, use git and automate repetitive work.

**npm** is Node's package manager. A project's `package.json` lists the packages it depends on and the **scripts** that run it (`npm start`, `npm test`, `npm run build`). `npm install` downloads the packages into `node_modules/` and records the exact versions in `package-lock.json`.

**Environment variables** are named strings the operating system passes to every program (`PORT=8080`). They let the same code use different settings on your laptop, in CI and in production.

## Why it matters
Every project you join will say "run `npm install`, then `npm start`", and every deployment is configured through environment variables. Being fluent in the terminal makes you faster at everything: a one-line pipeline can answer "how many files use this function?" in a second. Misunderstanding version ranges is a common cause of "it worked yesterday" builds.

## A small example
```sh
pwd                              # where am I?
ls src                           # what is in src/?
cd src/components                # move there (cd .. goes up one level)

grep -rn "fetch(" src            # every line that calls fetch, with file and line number
grep -r "TODO" src | wc -l       # pipe: count those lines
find src -name "*.test.ts"       # every test file
npm test > test-output.txt 2>&1  # save output and errors to a file

npm install dayjs                # adds "dayjs": "^1.11.13" to dependencies
npm install -D vitest            # -D: devDependencies (only for building and testing)
npm run build                    # any script in package.json

PORT=8080 npm start              # set an environment variable for one command (macOS, Linux, Git Bash)
```
```js
// Read config from the environment, with defaults for local development.
const port = Number(process.env.PORT ?? 3000);   // env values are always strings
```
The full worked example is in `src/examples/16-command-line/cheatsheet.md`.

## Key terms
- **Working directory**: the folder commands run in (`pwd`). Relative paths start from it.
- **Pipe (`|`) and redirect (`>`, `>>`, `2>&1`)**: send output to another command / to a file (overwrite, append, include errors).
- **Exit code**: a number a program returns; 0 means success. CI, git bisect and `&&` all use it.
- **PATH**: the list of folders the shell searches for programs. `npx` runs tools from `node_modules/.bin`.
- **Semantic versioning (semver)**: `MAJOR.MINOR.PATCH`. Major = breaking, minor = new features, patch = fixes.
- **Range**: `^1.4.2` allows `>=1.4.2 <2.0.0`; `~1.4.2` allows `>=1.4.2 <1.5.0`; `*` allows anything.
- **Lockfile**: `package-lock.json`, the exact tree that was installed. Commit it; `npm ci` installs exactly that.
- **Node version manager**: tools like nvm, fnm or Volta switch Node versions per project (often from an `.nvmrc` file).

## Check your understanding
1. What is the difference between `>` and `|`?
2. Why is `"*"` a risky version range, and what does the lockfile protect you from?
3. `DEBUG=false` is set. Why does `if (process.env.DEBUG)` still run the debug code?
4. Where do test runners and linters belong: `dependencies` or `devDependencies`? Why?

## Further reading
- The Missing Semester of Your CS Education (MIT): The Shell https://missing.csail.mit.edu/2020/course-shell/
- npm Docs: scripts https://docs.npmjs.com/cli/using-npm/scripts
- npm Docs: About semantic versioning https://docs.npmjs.com/about-semantic-versioning
- npm semver calculator https://semver.npmjs.com/
- The Twelve-Factor App: Config https://12factor.net/config
