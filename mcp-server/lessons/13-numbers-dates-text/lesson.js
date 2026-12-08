const FILE = 'src/utils/format.ts';
const json = v => JSON.stringify(v);

export default {
  id: 'numbers-dates-text',
  title: 'Numbers, dates and text: the classic gotchas',
  summary: 'Fix floating point money, a due date that shifts by a day, a title cut through an emoji, and a broken A to Z sort.',
  example: 'src/examples/13-numbers-dates-text/receipt.ts',
  concept: `
Numbers, dates and strings look simple and hide some of the most common production bugs.

  - Floating point: 0.1 + 0.2 is 0.30000000000000004. Store money as whole cents (integers),
    add those, and format with Intl.NumberFormat only for display.
  - Dates: a Date is a moment (milliseconds since 1970 UTC). "2026-01-31" with no time is parsed as
    midnight UTC, which is still Jan 30 in the Americas. Store moments in UTC (ISO 8601) and format them
    in the user's time zone; treat date-only values as calendar days.
  - Text: string.length counts UTF-16 code units, not characters. An emoji can be 2 to 7+ units.
    Intl.Segmenter splits text into graphemes, the characters a person sees.
  - Sorting: the default sort compares code units, so "Zebra" comes before "apple" and "Éclair" goes
    last. localeCompare / Intl.Collator sort the way people read.
`,
  task: `
src/utils/format.ts formats budgets, due dates and titles. Four functions are wrong:

1. formatTotal([0.1, 0.2]) shows "$0.30000000000000004". It must show "$0.30", and "$1,234.50" for [1234.5].
   Add whole cents, then format as US dollars.
2. formatDueDate("2026-01-31", "America/Los_Angeles") shows Jan 30. A due date must be "Jan 31, 2026" in every
   time zone.
3. truncateTitle cuts an emoji in half. Count graphemes, not string length.
4. sortTitles puts "Zebra" before "banana" and "Éclair" after "Zebra". Sort ignoring case and accents.

formatTimestamp is already correct: compare it with formatDueDate.
`,
  hints: [
    'Open src/examples/13-numbers-dates-text/receipt.ts. It has a section for each trap: cents, dates and time zones, graphemes, and locale-aware sorting.',
    '1: Math.round(price * 100) for each price, sum the integers, then Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100). 2: format the date in UTC, not in the user\'s zone. 3: Array.from(new Intl.Segmenter("en", { granularity: "grapheme" }).segment(title), s => s.segment). 4: a.localeCompare(b, "en", { sensitivity: "base" }).',
    '2: new Intl.DateTimeFormat(\'en-US\', { month: \'short\', day: \'numeric\', year: \'numeric\', timeZone: \'UTC\' }).format(new Date(due));  3: const g = Array.from(new Intl.Segmenter(\'en\', { granularity: \'grapheme\' }).segment(title), s => s.segment); return g.length <= max ? title : g.slice(0, max).join(\'\') + \'…\';',
  ],
  checks: [
    {
      name: 'formatTotal adds cents and formats as dollars',
      run: async ({ importTs }) => {
        const { formatTotal } = await importTs(FILE);
        const cases = [[[0.1, 0.2], '$0.30'], [[1234.5], '$1,234.50'], [[19.99, 5.01, 0.1], '$25.10'], [[], '$0.00']];
        for (const [input, expected] of cases) {
          const got = formatTotal(input);
          if (got !== expected) return `formatTotal(${json(input)}) should be "${expected}", got ${json(got)}.`;
        }
        return true;
      },
    },
    {
      name: 'formatDueDate shows the same day in every time zone',
      run: async ({ importTs }) => {
        const { formatDueDate } = await importTs(FILE);
        for (const tz of ['America/Los_Angeles', 'UTC', 'Pacific/Auckland']) {
          const got = formatDueDate('2026-01-31', tz);
          if (got !== 'Jan 31, 2026') return `In ${tz}, "2026-01-31" should show "Jan 31, 2026", got ${json(got)}.`;
        }
        return true;
      },
    },
    {
      name: 'truncateTitle counts graphemes, not code units',
      run: async ({ importTs }) => {
        const { truncateTitle } = await importTs(FILE);
        const cases = [['Go 👍🏽 team', 4, 'Go 👍🏽…'], ['Café', 4, 'Café'], ['Short', 10, 'Short'], ['Plain text', 5, 'Plain…']];
        for (const [title, max, expected] of cases) {
          const got = truncateTitle(title, max);
          if (got !== expected) return `truncateTitle(${json(title)}, ${max}) should be ${json(expected)}, got ${json(got)}.`;
        }
        return true;
      },
    },
    {
      name: 'sortTitles sorts like a person reads, without mutating',
      run: async ({ importTs }) => {
        const { sortTitles } = await importTs(FILE);
        const input = ['banana', 'Apple', 'Éclair', 'cherry', 'Zebra'];
        const out = sortTitles(input);
        if (json(input) !== json(['banana', 'Apple', 'Éclair', 'cherry', 'Zebra'])) return 'sortTitles changed its input. Sort a copy.';
        const expected = ['Apple', 'banana', 'cherry', 'Éclair', 'Zebra'];
        return json(out) === json(expected) || `Expected ${json(expected)}, got ${json(out)}.`;
      },
    },
  ],
  takeaway: `
Money in cents, moments in UTC, calendar dates as calendar dates, graphemes for "characters", and locale-aware
comparison for sorting. The same rules apply in databases (DECIMAL or integer cents, TIMESTAMP WITH TIME ZONE,
collations) and in every language, so these bugs follow you everywhere until you know them.
`,
};
