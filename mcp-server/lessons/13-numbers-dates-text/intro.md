# Numbers, dates and text: the classic gotchas

## What it is
Three kinds of data that every app handles and that behave differently from how they look:

- **Numbers** in JavaScript are 64-bit floating point. Most decimals (0.1, 0.2) cannot be stored exactly, so arithmetic on them drifts. Whole numbers are exact up to 2^53.
- **Dates**: a `Date` is a single moment, counted in milliseconds from 1970 in UTC. What clock time and calendar day that moment is depends on the time zone you show it in.
- **Text**: JavaScript strings are sequences of UTF-16 code units. One visible character (a grapheme) can be one unit, two (most emoji), or many (emoji joined with zero-width joiners, letters with combining accents).

## Why it matters
A total that shows `$0.30000000000000004`, a due date that is a day early for half your users, a character counter that disagrees with what people see, and a list where "Zebra" sorts before "apple" are all real, common bugs. They are easy to avoid once you know the rules, and painful to fix after bad data has been stored.

## A small example
```js
0.1 + 0.2;                         // 0.30000000000000004
(10 + 20) / 100;                   // 0.3: add cents, divide once at the end
new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(1234.5);
// '$1,234.50'

new Date('2026-07-04');            // midnight UTC = evening of July 3 in New York
new Date('2026-07-04T15:00:00Z').toLocaleString('en-US', { timeZone: 'Asia/Tokyo' });
// '7/5/2026, 12:00:00 AM': same moment, different day in Tokyo

'👍🏽'.length;                       // 4
[...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment('👍🏽')].length; // 1

['b', 'B', 'a', 'á'].sort();       // ['B', 'a', 'b', 'á']
['b', 'B', 'a', 'á'].sort((x, y) => x.localeCompare(y)); // ['a', 'á', 'b', 'B']
```
The full worked example is in `src/examples/13-numbers-dates-text/receipt.ts`.

## Key terms
- **Floating point**: a binary format for fractions; fast, but inexact for most decimals.
- **Integer cents (minor units)**: storing money as whole numbers of the smallest unit, so sums are exact.
- **BigInt**: exact integers of any size (`10n`), for values past `Number.MAX_SAFE_INTEGER`.
- **UTC and ISO 8601**: the reference time zone, and the standard string format `2026-01-31T09:30:00Z`.
- **Time zone and DST**: a region's offset from UTC, which can change during the year (daylight saving time).
- **Intl**: the built-in internationalisation API: `NumberFormat`, `DateTimeFormat`, `Segmenter`, `Collator`.
- **Code unit / code point / grapheme**: a UTF-16 unit / a Unicode character number / what a person sees as one character.
- **Normalization**: making equivalent text (é vs e + accent) use the same code points, with `normalize('NFC')`.

## Check your understanding
1. Why is adding whole cents exact while adding dollars like 0.1 is not?
2. A user in California picks the due date 2026-01-31. Why might `new Date('2026-01-31')` show Jan 30 for them?
3. What is the difference between storing a meeting time and storing a birthday?
4. Why can't `title.length > 20` reliably enforce a 20-character limit?

## Further reading
- MDN: Number (precision) https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number
- MDN: Intl.DateTimeFormat https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat
- MDN: Intl.Segmenter https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter
- MDN: String.prototype.localeCompare() https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/localeCompare
- What Every Programmer Should Know About Floating-Point Arithmetic https://floating-point-gui.de/
