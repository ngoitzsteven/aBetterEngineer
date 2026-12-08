# Writing documentation

## What it is
Documentation is everything that explains a project to people: the **README** that says what it is and how to run it, **doc comments** that describe functions to whoever calls them, **code comments** that explain why something is done a certain way, and records of **decisions** like architecture decision records (ADRs). API docs, guides and good commit messages are documentation too.

## Why it matters
Code is read far more often than it is written. A README with a missing step costs every new teammate an hour. A function without a clear contract gets misused. A strange-looking line without a comment gets "cleaned up" and the bug it prevented comes back. A decision nobody wrote down gets argued again a year later. Clear writing is also how engineers are judged in reviews, design docs and promotions.

## A small example
```ts
// Comment that repeats the code (delete it):
// multiply by 1000
const ms = seconds * 1000;

// Comment that explains why (keep it):
// setTimeout takes milliseconds, but the API sends seconds.
const ms = seconds * 1000;

/**
 * Parses a duration like "1h30m" into minutes.
 *
 * @param text - Hours and/or minutes, like "2h", "45m" or "1h30m". Spaces are ignored.
 * @returns The total minutes, or NaN if the text is not a duration.
 * @example
 * parseDuration('1h30m'); // 90
 */
export function parseDuration(text: string): number { /* ... */ }
```
The full worked example is in `src/examples/25-documentation/docs-guide.md`.

## Key terms
- **README**: the front page of a project: what, why, requirements, getting started, usage, configuration.
- **TSDoc / JSDoc**: the `/** ... */` comment format with tags like `@param`, `@returns`, `@throws`, `@example`, shown by editors on hover.
- **Contract**: what a function promises: valid inputs, output, errors, side effects.
- **Why-comment**: a comment that records a reason, constraint or trap the code itself cannot show.
- **ADR (architecture decision record)**: a short, dated file with a decision's context, the options, the choice and its consequences.
- **Audience**: who will read it and what they need. A tutorial, a reference and an explanation are different documents.

## Check your understanding
1. How do you know a README works? Who should test it?
2. What belongs in a doc comment, and what belongs in a code comment inside the function?
3. A comment says `// increment i`. What should you do with it?
4. Why does an ADR record the options that were NOT chosen?

## Further reading
- Make a README https://www.makeareadme.com/
- TSDoc https://tsdoc.org/
- Michael Nygard: Documenting architecture decisions https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions
- Diátaxis: a systematic approach to technical documentation https://diataxis.fr/
