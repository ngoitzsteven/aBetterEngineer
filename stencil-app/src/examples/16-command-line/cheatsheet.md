# Example for lesson 16: Command line, npm and the dev environment

Commands you will use every week, tried out on this Stencil project. Run them from the project folder.
On Windows, use Git Bash or WSL for the shell commands; npm works the same everywhere.

## Moving around

```sh
pwd                          # print the working directory
ls                           # list files (ls -la shows hidden files and details)
cd src/utils                 # change directory; cd .. goes up, cd ~ goes home, cd - goes back
cat tasks.ts                 # print a file
```

## Searching

```sh
grep -rn "@State" src                    # -r recursive, -n line numbers
grep -rl "fetch" src                     # -l only the file names
grep -r "TODO" src --include="*.tsx"     # only .tsx files
grep -ri "error" src                     # -i ignore case
find src -name "*.css"                   # files by name
```

## Pipes and redirects

A pipe sends one command's output into the next. Each command does one small thing.

```sh
grep -r "@Prop" src | wc -l              # how many @Prop lines?
ls src/components | sort                 # sorted list
grep -rho "@[A-Z][a-z]*" src | sort | uniq -c | sort -rn
#   12 @Prop        count every decorator, most used first
#    6 @State
npm test > results.txt                   # > writes output to a file (replaces it)
npm test >> results.txt                  # >> appends
npm test > results.txt 2>&1              # 2>&1 includes error output too
npm run build && npm start               # && runs the second only if the first succeeded (exit code 0)
```

## npm scripts

This project's package.json:

```json
"scripts": {
  "build": "stencil build",
  "start": "stencil build --dev --watch --serve"
}
```

```sh
npm start                    # start and test have shortcuts
npm run build                # every other script needs "run"
npm run                      # list all scripts
npx stencil --version        # run a tool from node_modules/.bin without a script
```

## Dependencies and versions

```sh
npm install                  # install everything in package.json, update the lockfile if needed
npm ci                       # install EXACTLY what package-lock.json says (use in CI)
npm install dayjs            # add a runtime dependency
npm install -D @stencil/core # add a dev dependency (build and test tools)
npm outdated                 # what has newer versions
npm ls dayjs                 # which version is installed, and why
```

Reading a range (MAJOR.MINOR.PATCH):

| Range | Accepts | Use |
|---|---|---|
| `1.11.13` | exactly that | when you must lock one version |
| `~1.11.13` | 1.11.13 up to, not including, 1.12.0 | patches only |
| `^1.11.13` | 1.11.13 up to, not including, 2.0.0 | the npm default: no breaking majors |
| `*` or `latest` | anything | almost never: the next major can break you |

## Environment variables

```sh
echo $HOME                   # read one
PORT=8080 npm start          # set it for one command
export API_URL=https://api.example.com   # set it for the rest of this terminal session
```

```js
// config.js: read once, convert types, give defaults that work on a laptop.
export function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT ?? 3333),
    logLevel: env.LOG_LEVEL ?? 'info',
    useMocks: env.USE_MOCKS === 'true', // env values are strings: "false" is truthy!
  };
}
// Taking env as a parameter makes it easy to test: loadConfig({ PORT: '9000' })
```

Never commit secrets. Keep local values in a `.env` file that is listed in `.gitignore`, and commit a
`.env.example` with the names and safe placeholder values.

## Node versions

```sh
node -v                      # which Node is active
nvm install 22 && nvm use 22 # nvm (macOS/Linux); fnm and Volta work similarly and on Windows
echo "22" > .nvmrc           # pin the project's Node version so `nvm use` picks it up
```
