import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

const LAB = 'labs/git';
const labDir = projectDir => path.join(projectDir, LAB);
const answersFile = dir => path.join(dir, '.git', 'abe-lab.json');

// The lab's own commits use a fixed author and dates, so they never depend on the student's git config.
let clock = Date.UTC(2026, 0, 5, 9, 0, 0) / 1000;
function labEnv() {
  clock += 3600;
  const date = `${clock} +0000`;
  return {
    ...process.env,
    GIT_AUTHOR_NAME: 'Lab Bot',
    GIT_AUTHOR_EMAIL: 'lab@example.com',
    GIT_COMMITTER_NAME: 'Lab Bot',
    GIT_COMMITTER_EMAIL: 'lab@example.com',
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_DATE: date,
  };
}

/** Runs git in the lab. Returns trimmed stdout. */
function git(dir, args, { env = process.env, allowFail = false } = {}) {
  try {
    return execFileSync('git', ['-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=', ...args], {
      cwd: dir,
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch (err) {
    if (allowFail) return null;
    throw new Error(`git ${args.join(' ')} failed: ${(err.stderr || err.message).trim()}`);
  }
}

// ---------- the files the lab history is built from ----------

const SORT_GOOD = '  return [...tasks].sort((a, b) => a.priority - b.priority || a.title.localeCompare(b.title));';
const SORT_BAD = '  return [...tasks].sort((a, b) => b.priority - a.priority || a.title.localeCompare(b.title));';
const CREATE_LINE = '  return { id: nextId, title: title.trim(), done: false, priority: 2 };';
const CREATE_MAIN = '  return { id: nextId, title: title.trim(), done: false, priority: 3 };';
const CREATE_FEATURE = '  return { id: nextId, title: title.trim().slice(0, 80), done: false, priority: 2 };';
const CREATE_RESOLVED = '  return { id: nextId, title: title.trim().slice(0, 80), done: false, priority: 3 };';

const EXTRA = {
  filter: `export function filterTasks(tasks, filter) {
  if (filter === 'active') return tasks.filter(t => !t.done);
  if (filter === 'done') return tasks.filter(t => t.done);
  return tasks;
}
`,
  toggle: `export function toggleTask(tasks, id) {
  return tasks.map(t => (t.id === id ? { ...t, done: !t.done } : t));
}
`,
  remove: `export function removeTask(tasks, id) {
  return tasks.filter(t => t.id !== id);
}
`,
};

function tasksJs({ sort = SORT_GOOD, create = CREATE_LINE, extras = [], header = '// Task helpers for the git lab.' } = {}) {
  return `${header}
// Plain JavaScript, so \`node test-sort.mjs\` runs on any commit.

export function sortTasks(tasks) {
${sort}
}

export function countRemaining(tasks) {
  return tasks.filter(t => !t.done).length;
}

${extras.map(e => EXTRA[e] + '\n').join('')}export function createTask(tasks, title) {
  const nextId = tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
${create}
}
`;
}

const TEST_SORT = `// Exits with code 0 when sortTasks works and 1 when it does not, so \`git bisect run\` can use it.
import { sortTasks } from './tasks.js';

const tasks = [
  { id: 1, title: 'b', priority: 2 },
  { id: 2, title: 'a', priority: 1 },
  { id: 3, title: 'c', priority: 2 },
];
const got = sortTasks(tasks).map(t => t.id).join(',');
if (got !== '2,1,3') {
  console.error(\`sortTasks is broken: got \${got}, expected 2,1,3\`);
  process.exit(1);
}
console.log('sortTasks OK');
`;

const notes = lines => `# Git lab notes\n\n${lines.join('\n')}\n`;
const NOTE = {
  run: '- Run the sort test with `node test-sort.mjs`.',
  shape: '- A task is { id, title, done, priority }.',
  priority: '- Priority 1 is the most important.',
  wip: '- Commit messages: short summary line, blank line, then why.',
};

const README = `# Git lab

A small repository with its own history, for practising git. It is separate from the task board.
The exercises are listed by start_lesson; run \`git log --oneline --graph --all\` to look around.
`;

// ---------- setup ----------

async function write(dir, files) {
  for (const [name, content] of Object.entries(files)) await fs.writeFile(path.join(dir, name), content);
}

async function commit(dir, files, message) {
  await write(dir, files);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '-m', message], { env: labEnv() });
  return git(dir, ['rev-parse', 'HEAD']);
}

async function setup(projectDir) {
  const dir = labDir(projectDir);
  await fs.rm(dir, { recursive: true, force: true });
  await fs.mkdir(dir, { recursive: true });
  git(dir, ['init', '-q', '-b', 'main']);

  await commit(dir, { 'README.md': README, 'tasks.js': tasksJs(), 'test-sort.mjs': TEST_SORT, 'NOTES.md': notes([]) }, 'Add task helpers and a sort test');
  await commit(dir, { 'NOTES.md': notes([NOTE.run]) }, 'Explain how to run the sort test');
  await commit(dir, { 'tasks.js': tasksJs({ extras: ['filter'] }) }, 'Add filterTasks');

  // A feature branch from here that will conflict with main later.
  git(dir, ['checkout', '-q', '-b', 'feature/title-limit']);
  await commit(dir, { 'tasks.js': tasksJs({ extras: ['filter'], create: CREATE_FEATURE }) }, 'Limit new task titles to 80 characters');
  git(dir, ['checkout', '-q', 'main']);

  await commit(dir, { 'tasks.js': tasksJs({ extras: ['filter', 'toggle'] }) }, 'Add toggleTask');
  await commit(dir, { 'NOTES.md': notes([NOTE.run, NOTE.shape]) }, 'Document the task shape');
  // The bad commit: an innocent-looking tidy-up that reverses the sort.
  const bad = await commit(
    dir,
    { 'tasks.js': tasksJs({ extras: ['filter', 'toggle'], sort: SORT_BAD, header: '// Task helpers for the git lab (tidied).' }) },
    'Tidy up helpers',
  );
  const after = { sort: SORT_BAD, header: '// Task helpers for the git lab (tidied).' };
  await commit(dir, { 'tasks.js': tasksJs({ ...after, extras: ['filter', 'toggle', 'remove'] }) }, 'Add removeTask');
  await commit(dir, { 'NOTES.md': notes([NOTE.run, NOTE.shape, NOTE.priority]) }, 'Note which priority comes first');
  await commit(dir, { 'tasks.js': tasksJs({ ...after, extras: ['filter', 'toggle', 'remove'], create: CREATE_MAIN }) }, 'Default new tasks to priority 3');
  const base = git(dir, ['rev-parse', 'HEAD']);

  // A commit that gets "lost": made on a branch that is then deleted.
  git(dir, ['checkout', '-q', '-b', 'labels']);
  const lost = await commit(dir, { 'labels.js': "export const priorityLabel = p => `P${p}`;\n" }, 'Add priorityLabel helper');
  git(dir, ['checkout', '-q', 'main']);
  git(dir, ['branch', '-q', '-D', 'labels']);

  // A mixed commit that should have been two.
  git(dir, ['checkout', '-q', '-b', 'wip']);
  const wip = await commit(
    dir,
    {
      'NOTES.md': notes([NOTE.run, NOTE.shape, NOTE.priority, NOTE.wip]),
      'tasks.js': tasksJs({ ...after, extras: ['filter', 'toggle', 'remove'], create: CREATE_MAIN }).replace(
        'export function countRemaining',
        'export function countDone(tasks) {\n  return tasks.filter(t => t.done).length;\n}\n\nexport function countRemaining',
      ),
    },
    'WIP',
  );
  const wipTree = git(dir, ['rev-parse', `${wip}^{tree}`]);
  git(dir, ['checkout', '-q', 'main']);

  await fs.writeFile(answersFile(dir), JSON.stringify({ bad, base, lost, wipTree }, null, 2));
}

// ---------- checks ----------

async function lab(projectDir) {
  const dir = labDir(projectDir);
  let answers;
  try {
    answers = JSON.parse(await fs.readFile(answersFile(dir), 'utf8'));
  } catch {
    throw new Error(`No git lab found at ${dir}. Call start_lesson with "git" to create it.`);
  }
  const rev = ref => git(dir, ['rev-parse', '--verify', '-q', ref], { allowFail: true });
  const isAncestor = (a, b) => git(dir, ['merge-base', '--is-ancestor', a, b], { allowFail: true }) !== null;
  return { dir, answers, rev, isAncestor, show: spec => git(dir, ['show', spec], { allowFail: true }) };
}

async function solve(projectDir) {
  const dir = labDir(projectDir);
  const { bad, lost } = JSON.parse(await fs.readFile(answersFile(dir), 'utf8'));
  const run = args => git(dir, args, { env: labEnv() });
  run(['tag', 'broke-sorting', bad]);
  run(['branch', 'recovered', lost]);
  run(['checkout', '-q', 'wip']);
  run(['reset', '-q', 'HEAD~1']);
  run(['add', 'tasks.js']);
  run(['commit', '-q', '-m', 'Add countDone']);
  run(['add', 'NOTES.md']);
  run(['commit', '-q', '-m', 'Add a note on commit messages']);
  run(['checkout', '-q', 'main']);
  git(dir, ['merge', '-q', 'feature/title-limit'], { env: labEnv(), allowFail: true }); // stops with a conflict
  const conflicted = await fs.readFile(path.join(dir, 'tasks.js'), 'utf8');
  const resolved = conflicted.replace(/<<<<<<<[\s\S]*?>>>>>>>[^\n]*\n/, CREATE_RESOLVED + '\n');
  await fs.writeFile(path.join(dir, 'tasks.js'), resolved);
  run(['add', 'tasks.js']);
  run(['commit', '-q', '--no-edit']);
  run(['revert', '--no-edit', bad]);
}

export default {
  id: 'git',
  title: 'Git and collaboration',
  summary: 'Resolve a merge conflict, split a mixed commit, recover a lost commit with reflog, and find a bad commit with bisect.',
  example: 'src/examples/15-git/workflow.md',
  sandbox: LAB,
  concept: `
Git records snapshots of your project (commits) in a graph. Branches and tags are just names that point
at commits; HEAD is where you are now.

  - Staging: git add chooses what goes into the next commit. git add -p picks individual hunks.
  - Merging joins two branches. When both changed the same lines, git stops and marks a conflict in
    the file; you edit it, git add it, and commit.
  - Undo: git restore (discard file changes), git reset (move a branch, rewriting history: only on
    your own unpushed work), git revert (a new commit that undoes an old one: safe on shared branches).
  - git reflog lists everywhere HEAD has been, so "lost" commits can be found and given a branch again.
  - git bisect binary-searches history for the commit that introduced a bug; git bisect run automates
    it with a script that exits 0 for good and 1 for bad.
`,
  task: `
start_lesson created a separate practice repository in labs/git inside your project (the task board is not
touched). cd into it and run git log --oneline --graph --all to look around. Then:

1. Merge conflict: merge feature/title-limit into main. Keep BOTH changes in createTask: the title limit
   from the branch and priority 3 from main. Finish the merge with a commit.
2. Split a commit: the last commit on branch wip, "WIP", mixes two changes. Replace it with two commits on
   wip: one that changes only tasks.js and one that changes only NOTES.md. The final files must not change.
3. Recover a lost commit: someone deleted the branch with the "Add priorityLabel helper" commit. Find it
   with git reflog and create a branch called recovered pointing at it.
4. Bisect: node test-sort.mjs fails on main. Use git bisect to find the commit that broke sorting, tag it
   broke-sorting, then undo it on main with git revert (do not rewrite main's history).

If git asks who you are, set git config user.name and user.email first.
`,
  hints: [
    'Open src/examples/15-git/workflow.md. It walks through each of these commands with example output. Do the exercises in order, and run git status often: it tells you what state you are in and what to do next.',
    '1: git checkout main, git merge feature/title-limit, edit tasks.js to keep both changes and delete the <<<<<<< ======= >>>>>>> lines, git add tasks.js, git commit. 2: git checkout wip, git reset HEAD~1 (keeps the changes, undoes the commit), then add and commit each file separately. 3: git reflog, look for the commit message. 4: git bisect start, git bisect bad, git bisect good <first commit>, git bisect run node test-sort.mjs.',
    '3: git branch recovered <hash from reflog>.  4: after bisect names the commit, git bisect reset, git tag broke-sorting <hash>, git checkout main, git revert <hash>.',
  ],
  checks: [
    {
      name: 'feature/title-limit is merged into main with both changes kept',
      run: async ({ projectDir }) => {
        const { rev, isAncestor, show } = await lab(projectDir);
        if (rev('MERGE_HEAD')) return 'A merge is still in progress. Resolve the conflict, git add tasks.js, then git commit.';
        if (!isAncestor('feature/title-limit', 'main')) return 'main does not contain feature/title-limit yet. Run git merge feature/title-limit on main.';
        const file = show('main:tasks.js') ?? '';
        if (/^(<<<<<<<|=======|>>>>>>>)/m.test(file)) return 'tasks.js on main still has conflict markers.';
        if (!/title\.trim\(\)\.slice\(0,\s*80\)/.test(file)) return "main's createTask lost the 80 character title limit from the branch.";
        if (!/priority:\s*3\s*\}/.test(file)) return "main's createTask lost priority 3 from main.";
        return true;
      },
    },
    {
      name: 'the WIP commit is split into two focused commits',
      run: async ({ projectDir }) => {
        const { dir, answers, rev } = await lab(projectDir);
        if (!rev('wip')) return 'Branch wip is missing.';
        if (rev('wip~2') !== answers.base) return 'wip should be exactly two commits on top of where it started (the "Default new tasks to priority 3" commit). Did you rebase or add extra commits?';
        const changed = ref => git(dir, ['diff-tree', '--no-commit-id', '--name-only', '-r', ref]).split('\n').filter(Boolean).sort();
        const files = [changed('wip~1'), changed('wip')];
        if (!files.every(f => f.length === 1)) return `Each commit should change exactly one file, got ${JSON.stringify(files)}.`;
        if (files[0][0] === files[1][0]) return 'Both commits change the same file. One should change tasks.js, the other NOTES.md.';
        return rev('wip^{tree}') === answers.wipTree || 'The files on wip are different from the original WIP commit. Splitting should not change the final content.';
      },
    },
    {
      name: 'the lost commit is recovered on branch recovered',
      run: async ({ projectDir }) => {
        const { answers, rev, isAncestor } = await lab(projectDir);
        if (!rev('recovered')) return 'There is no branch called recovered. Find the commit with git reflog, then git branch recovered <hash>.';
        return isAncestor(answers.lost, 'recovered') || 'Branch recovered does not contain the "Add priorityLabel helper" commit.';
      },
    },
    {
      name: 'the commit that broke sorting is tagged and reverted',
      run: async ({ projectDir }) => {
        const { dir, answers, rev, isAncestor, show } = await lab(projectDir);
        const tagged = rev('broke-sorting^{commit}');
        if (!tagged) return 'There is no tag called broke-sorting. Find the commit with git bisect, then git tag broke-sorting <hash>.';
        if (tagged !== answers.bad) return 'broke-sorting points at the wrong commit. Run git bisect again, and use git bisect run node test-sort.mjs to let git test each commit.';
        if (!isAncestor(answers.bad, 'main')) return 'The bad commit is no longer in main\'s history. Undo it with git revert, which adds a new commit, instead of rewriting history.';
        const reverted = git(dir, ['log', 'main', '--format=%H', `--grep=This reverts commit ${answers.bad}`]);
        if (!reverted) return 'main has no revert of the bad commit yet. Run git revert <hash> on main.';
        return /a\.priority - b\.priority/.test(show('main:tasks.js') ?? '') || 'sortTasks on main is still broken.';
      },
    },
  ],
  solve,
  setup,
  solution: `
Commands that solve the lab (hashes differ on your machine):

\`\`\`sh
cd labs/git

# 1. Merge conflict
git checkout main
git merge feature/title-limit          # CONFLICT in tasks.js
# edit tasks.js: keep one line with both changes, delete the markers:
#   return { id: nextId, title: title.trim().slice(0, 80), done: false, priority: 3 };
git add tasks.js
git commit --no-edit

# 2. Split the WIP commit
git checkout wip
git reset HEAD~1                       # undo the commit, keep the changes in the files
git add tasks.js && git commit -m "Add countDone"
git add NOTES.md && git commit -m "Add a note on commit messages"

# 3. Recover the lost commit
git reflog                             # find "Add priorityLabel helper"
git branch recovered <hash>

# 4. Bisect and revert
git checkout main
git bisect start
git bisect bad                         # main is broken
git bisect good $(git rev-list --max-parents=0 HEAD)   # the first commit was fine
git bisect run node test-sort.mjs      # git names the first bad commit: "Tidy up helpers"
git bisect reset
git tag broke-sorting <hash>
git revert <hash>
\`\`\`
`,
  takeaway: `
Merging, focused commits, reflog and bisect are what make git a safety net instead of a source of fear.
Small, single-purpose commits make review easier and make bisect and revert precise. Rewrite history only
on your own unpushed work; on shared branches, add new commits (merge, revert) instead.
`,
};
