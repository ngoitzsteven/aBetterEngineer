# Git and collaboration

## What it is
Git is a version control system: it records snapshots of a project over time so you can see what changed, when, why and by whom, work on several things at once, and go back when something breaks.

- A **commit** is a snapshot of every file plus a message and a pointer to its parent commit(s). Together they form a graph.
- A **branch** is a movable name that points at a commit. A **tag** is a name that stays put. **HEAD** is the commit you have checked out.
- The **staging area** (index) is what will go into the next commit. You choose it with `git add`.
- **Remotes** (like GitHub) hold copies of the graph. `push` and `pull` exchange commits; a **pull request** asks for your branch to be merged and reviewed.

## Why it matters
Every team uses git every day. Confidence with it means you can experiment without fear, review and be reviewed, recover from mistakes, and find which change broke something. Most "git disasters" are recoverable in a minute once you know `status`, `log`, `reflog` and `revert`.

## A small example
```sh
git switch -c fix-login          # new branch from where you are
# ...edit files...
git status                       # what changed, what is staged
git add -p                       # stage hunks one by one
git commit -m "Fix login redirect after timeout"
git log --oneline --graph --all  # see the history graph

git switch main
git merge fix-login              # join the branch into main
# CONFLICT? open the file, keep what is right, delete <<<<<<< ======= >>>>>>>
git add login.ts && git commit

git revert a1b2c3d               # new commit that undoes a1b2c3d (safe on shared branches)
git reflog                       # every place HEAD has been, including "lost" commits
git bisect start; git bisect bad; git bisect good v1.0
git bisect run npm test          # git finds the first bad commit for you
```
The full worked example is in `src/examples/15-git/workflow.md`.

## Key terms
- **Working tree / staging area / repository**: your files, what is lined up for the next commit, and the saved history.
- **Merge vs rebase**: merge joins histories with a merge commit; rebase replays your commits on top of another branch, rewriting them.
- **Merge conflict**: both sides changed the same lines; git marks them and asks you to decide.
- **restore / reset / revert**: discard file changes / move a branch (rewrites history) / add a commit that undoes another.
- **reflog**: a local log of where HEAD and branches pointed, kept for about 90 days.
- **bisect**: a binary search through history for the commit that introduced a bug.
- **Atomic commit**: a commit that does one thing, so it is easy to review, revert and bisect.

## Check your understanding
1. Why is `git revert` safe on a shared branch when `git reset` is not?
2. You deleted a branch with unmerged work. Where can you find its last commit?
3. Bisect searches 1,000 commits. About how many commits do you need to test?
4. Why does a commit that mixes a refactor and a bug fix make a later bisect or revert harder?

## Further reading
- Pro Git (free book) https://git-scm.com/book/en/v2
- Git: git-bisect https://git-scm.com/docs/git-bisect
- Git: git-reflog https://git-scm.com/docs/git-reflog
- GitHub Docs: Resolving a merge conflict using the command line https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/addressing-merge-conflicts/resolving-a-merge-conflict-using-the-command-line
