# Example for lesson 15: Git and collaboration

A day of work on a recipe app, showing each command from the lesson with the output you would see.
The lesson's practice repository (labs/git) has the same situations with different files.

## 1. A focused branch and commits

```sh
git switch -c add-servings          # create a branch and move to it
# edit recipe.js and README.md
git status
#   modified:   README.md
#   modified:   recipe.js
git add -p recipe.js                # stage hunk by hunk: y = stage, n = skip, s = split smaller
git commit -m "Scale ingredients by number of servings"
git add README.md
git commit -m "Document the servings option"
```

Two small commits instead of one mixed one: each can be reviewed, reverted or bisected on its own.
A good message has a short summary line (what), and if needed a blank line and a body (why).

## 2. Splitting a commit you already made

You committed both files together as "WIP" and have not pushed yet:

```sh
git reset HEAD~1                    # move the branch back one commit; the changes stay in your files
git add recipe.js && git commit -m "Scale ingredients by number of servings"
git add README.md && git commit -m "Document the servings option"
```

`reset` rewrites history, so only use it on commits nobody else has. `git reset --hard` also throws away
the changes in your files: avoid it unless you mean that.

## 3. A merge conflict

```sh
git switch main
git merge add-servings
# CONFLICT (content): Merge conflict in recipe.js
```

recipe.js now contains both versions:

```js
<<<<<<< HEAD
const DEFAULT_SERVINGS = 4;          // what main has
=======
const DEFAULT_SERVINGS = 2;          // what add-servings has
const MAX_SERVINGS = 12;
>>>>>>> add-servings
```

Decide what the code should be (often a mix of both), delete the three marker lines, then:

```sh
git add recipe.js                   # mark it resolved
git commit                          # git fills in the merge message
```

`git merge --abort` goes back to before the merge if you want to start again.

## 4. Recovering a "lost" commit

```sh
git branch -D experiment            # oops, it had a commit you needed
git reflog
# 3f9c2e1 HEAD@{0}: checkout: moving from experiment to main
# 8d41a07 HEAD@{1}: commit: Try a metric units toggle    <- here it is
git branch experiment 8d41a07       # a branch pointing at it again
```

Commits are only really deleted when nothing points at them AND the reflog entry expires (about 90 days).

## 5. Finding the commit that broke something

The unit conversion test passes on tag v1.2 and fails on main, 40 commits later.

```sh
git bisect start
git bisect bad                      # the current commit is broken
git bisect good v1.2                # this one was fine
# git checks out a commit in the middle. Test it, then say good or bad, about log2(40) = 6 times.
# Or let a script decide: exit code 0 = good, 1 = bad.
git bisect run node test-units.mjs
# 5e1d77b is the first bad commit
git bisect reset                    # back to where you started
```

## 6. Undoing a pushed commit

```sh
git revert 5e1d77b                  # a NEW commit that applies the opposite change
git push
```

`revert` keeps history intact, so it is safe on shared branches like main. Everyone else just pulls the new commit.

## Quick reference

| I want to... | Command |
|---|---|
| See what changed | `git status`, `git diff`, `git diff --staged` |
| Throw away changes to a file | `git restore <file>` |
| Unstage a file | `git restore --staged <file>` |
| Fix the last commit message (not pushed) | `git commit --amend` |
| Undo the last commit, keep the changes (not pushed) | `git reset HEAD~1` |
| Undo a pushed commit | `git revert <hash>` |
| See history as a graph | `git log --oneline --graph --all` |
| Find who last changed a line | `git blame <file>` |
