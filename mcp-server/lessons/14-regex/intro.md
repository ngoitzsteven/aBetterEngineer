# Regular expressions and text processing

## What it is
A regular expression (regex) is a pattern that describes text. `/\d{4}-\d{2}-\d{2}/` means "four digits, a dash, two digits, a dash, two digits". You use it to test whether text matches, to find and extract parts of it, and to replace them.

In JavaScript a regex is written between slashes, and used with `test`, `exec`, `match`, `matchAll`, `replace` and `split`.

## Why it matters
Form validation, search and replace in your editor, parsing log files, URL routing, linters and syntax highlighters all use regex. A small pattern can replace dozens of lines of string code. Used carelessly it causes bugs: validators that accept bad input, matches that swallow too much, and patterns that take minutes on one unlucky input and freeze a server.

## A small example
```js
const line = '2026-01-31 ERROR [db] timeout after 30s';

/^\d{4}-\d{2}-\d{2}/.test(line);            // true: starts with a date
/\d{4}-\d{2}-\d{2}/.test('x2026-01-31y');   // true! no anchors, so it matched inside
/^\d{4}-\d{2}-\d{2}$/.test('x2026-01-31y'); // false

// Named groups make extraction readable.
const m = /^(?<date>\S+) (?<level>[A-Z]+) \[(?<source>\w+)\]/.exec(line);
m.groups.level;                             // 'ERROR'

// g + matchAll finds every match.
[...'#a #b #c'.matchAll(/#(\w+)/g)].map(m => m[1]); // ['a', 'b', 'c']

// Greedy vs lazy.
'<b>x</b><b>y</b>'.match(/<b>(.+)<\/b>/)[1];  // 'x</b><b>y'
'<b>x</b><b>y</b>'.match(/<b>(.+?)<\/b>/)[1]; // 'x'

// replace with a callback.
'price: 5 USD'.replace(/(\d+) USD/, (_, n) => `$${n}.00`); // 'price: $5.00'
```
The full worked example is in `src/examples/14-regex/log-parser.ts`.

## Key terms
- **Character class**: a set of characters: `\d`, `\w`, `\s`, `[aeiou]`, `[^0-9]` (not a digit).
- **Quantifier**: how many: `*`, `+`, `?`, `{n}`, `{n,m}`.
- **Anchor**: a position, not a character: `^` start, `$` end, `\b` word boundary.
- **Capture group**: `( )` remembers what it matched; `(?<name> )` names it; `(?: )` groups without capturing.
- **Flags**: `g` global, `i` ignore case, `m` multiline (`^`/`$` per line), `u` Unicode.
- **Greedy / lazy**: match as much / as little as possible (`.*` vs `.*?`).
- **Backtracking and ReDoS**: when a match fails the engine tries other ways to split the input. Nested quantifiers like `(a+)+` can make that exponential, which attackers use to hang servers (Regular expression Denial of Service).

## Check your understanding
1. Why does a validator without `^` and `$` accept `"hello 2026-01-31"` as a date?
2. What is the difference between `.*` and `.*?` when there are two possible end markers?
3. Why does `/^(a+)+$/` become slow on `"aaaaaaaaaaaaaaaaaaaaaaaa!"` but not on `"aaaa"`?
4. Why should you not parse HTML or validate email addresses with one big regex?

## Further reading
- MDN: Regular expressions guide https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions
- MDN: String.prototype.matchAll() https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/matchAll
- OWASP: Regular expression Denial of Service https://owasp.org/www-community/attacks/Regular_expression_Denial_of_Service_-_ReDoS
- regex101 (test patterns interactively) https://regex101.com/
