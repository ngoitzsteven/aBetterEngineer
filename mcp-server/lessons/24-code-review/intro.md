# Code review: giving and receiving

## What it is
Code review is when teammates read a change before it is merged. On GitHub and similar tools this happens on a **pull request** (PR): the author describes the change, reviewers comment on specific lines, the author responds and updates the code, and someone approves it.

Review is not about finding someone to blame. It catches bugs and security problems early, spreads knowledge of the code base, and keeps it consistent. It is also where most engineers learn the most from each other.

## Why it matters
You will spend a lot of your working time reviewing other people's code, and your own code will be reviewed every day. Good reviewers find real problems fast and explain them so they get fixed without friction. Good authors make their changes easy to review: small, focused, well described and tested. Both are skills you can practise.

## A small example
```js
// PR: "Show the number of open tasks"
function openCount(tasks) {
  let count = 0;
  tasks.forEach(t => { if (t.done = false) count++; });
  return count;
}
```
A vague review: "This is wrong."

A useful review:

> **[blocker]** `stats.js:3` `t.done = false` assigns instead of comparing, so every task is set to not done and the count is always 0. Use `!t.done`. Could we add a test with one done and one open task? It would have caught this.

It names the line, explains what goes wrong and why it matters, suggests a fix, and labels how important it is.

The full worked example is in `src/examples/24-code-review/review-guide.md`.

## Key terms
- **Pull request (PR) / merge request**: a proposed change, with a description, a diff and a discussion.
- **Diff**: the lines removed (`-`) and added (`+`) by a change.
- **Blocker / suggestion / nit / question**: must fix / worth considering / tiny and optional / you want to understand.
- **Actionable comment**: one the author can act on without guessing: what, why, and what to do.
- **Atomic PR**: one that does one kind of thing, so it is quick to review and easy to revert.
- **Approve / request changes**: the reviewer's verdict. Many teams require one or two approvals before merging.

## Check your understanding
1. What should a reviewer check first: naming, or whether the code works for an empty list? Why?
2. Rewrite "Why?" on a `setTimeout(fn, 0)` into a comment the author can act on.
3. Why should a rename across 40 files go in a different PR from a bug fix?
4. A reviewer leaves 15 nits on your PR. How do you respond?

## Further reading
- Google Engineering Practices: How to do a code review https://google.github.io/eng-practices/review/reviewer/
- Google Engineering Practices: The CL author's guide https://google.github.io/eng-practices/review/developer/
- Conventional Comments (labels for review comments) https://conventionalcomments.org/
- GitHub Docs: About pull request reviews https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews
