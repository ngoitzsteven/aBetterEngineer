# Example for lesson 24: Code review

A reviewer's guide, with a worked review of a small pull request that adds a "clear completed tasks" button.

## The pull request

```ts
// task-board.tsx
private clearCompleted = () => {
  for (let i = 0; i < this.tasks.length; i++) {
    if (this.tasks[i].done) this.tasks.splice(i, 1);
  }
  localStorage.setItem('tasks', JSON.stringify(this.tasks));
};

render() {
  return <button onClick={this.clearCompleted}>Clear</button>;
}
```

Description: "Adds clear button."

## Review checklist, in priority order

1. **Correctness**: does it do what it says for every input? Walk through it with real data: empty list, one item, two in a row, the last item.
2. **Safety**: user data, security (HTML injection, secrets, permissions), things that cannot be undone.
3. **Tests**: is the new behaviour tested? Would the tests fail if the code were wrong?
4. **Clarity**: names, size of functions, comments that explain why.
5. **Fit**: does it follow the patterns already in the code base?
6. Formatting and style: leave these to Prettier and the linter, not to people.

## The review, written well

> **[blocker]** `task-board.tsx:3` Removing items with `splice` inside a forward loop skips the next item: with two finished tasks in a row, the second one stays. It also mutates `this.tasks` in place, so Stencil will not re-render (lesson 2). Could this be `this.tasks = this.tasks.filter(t => !t.done)`? That fixes both.

> **[blocker]** `task-board.tsx:2` Clearing cannot be undone, and one mis-click deletes every finished task. Could we ask for confirmation, or show an "Undo" for a few seconds?

> **[suggestion]** `task-board.tsx:10` "Clear" is ambiguous next to the filter buttons. "Clear completed (3)" says what it does and how many.

> **[question]** `task-board.tsx:5` The rest of the board does not use localStorage yet. Is saving here intended, or should it go through the same place that saves other changes?

> **[nit]** The description could say why and how to test, see the template below.

Each comment points at a line, says what is wrong and why it matters, and proposes a fix or asks a real question. Labels tell the author what must change before merging.

## The same review, written badly

> This loop is wrong.
> Why localStorage??
> Bad UX.

All three are probably right, and none of them helps. The author has to guess what is wrong, why, and what you want instead, and "??" reads as annoyed.

## Tone

- Talk about the code, not the person: "this loop skips items", not "you broke it".
- Ask when you are not sure; you may be missing context.
- Say what is good, too, especially in a newcomer's first pull requests.
- If a thread goes back and forth more than twice, talk instead of typing.

## Receiving a review

- Assume good intent. The reviewer is helping you ship something that works.
- Reply to every comment: fix it, or explain why not. "Done" is a fine reply.
- Ask for clarification instead of guessing what a comment means.
- Disagreement is normal. Decide on facts (tests, data, docs) and move on.

## Keeping pull requests reviewable

- One kind of change per pull request: a refactor, a fix, a feature (with its tests), a dependency upgrade, a formatting run.
- Under about 400 changed lines when possible. Big features can land in steps behind a flag.
- Mechanical changes (renames, formatting) in their own pull request, so reviewers can skim them.

## A pull request description template

```md
## Summary
What changed, in one or two sentences.

## Why
The problem or issue (link it: closes #123).

## How to test
Steps a reviewer can follow, and which automated tests cover it.

## Notes
Anything surprising, risky, or left for later. Screenshots for UI changes.
```
