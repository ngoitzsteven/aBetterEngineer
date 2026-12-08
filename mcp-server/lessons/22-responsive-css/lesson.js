const FILE = 'src/components/board-columns/board-columns.css';

/** Splits CSS into { selector, body, media } rules. Good enough for flat CSS with @media blocks. */
function parseRules(css) {
  const rules = [];
  const walk = (text, media) => {
    let i = 0;
    while (i < text.length) {
      const open = text.indexOf('{', i);
      if (open === -1) break;
      const head = text.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      while (j < text.length && depth > 0) {
        if (text[j] === '{') depth++;
        if (text[j] === '}') depth--;
        j++;
      }
      const body = text.slice(open + 1, j - 1);
      if (head.startsWith('@media')) walk(body, head);
      else rules.push({ selector: head, body, media });
      i = j;
    }
  };
  walk(css, null);
  return rules;
}

/** Rough specificity [ids, classes/attributes/pseudo-classes, elements] of one selector. */
function specificity(selector) {
  const s = selector.replace(/::?[\w-]+\([^)]*\)/g, m => (m.startsWith('::') ? ' x' : ' .p'));
  const ids = (s.match(/#[\w-]+/g) ?? []).length;
  const classes = (s.match(/\.[\w-]+|\[[^\]]+\]|(?<!:):[\w-]+/g) ?? []).length;
  const elements = (s.replace(/[#.:][\w-]+|\[[^\]]+\]/g, ' ').match(/(^|[\s>+~])[a-z][\w-]*/gi) ?? []).length;
  return [ids, classes, elements];
}

const declarations = body => body.split(';').map(d => d.trim()).filter(Boolean).map(d => {
  const k = d.indexOf(':');
  return { prop: d.slice(0, k).trim(), value: d.slice(k + 1).trim() };
});

export default {
  id: 'responsive-css',
  title: 'Responsive layout and modern CSS',
  summary: 'Make a fixed-width layout mobile-first with CSS Grid, end a specificity war without !important, and add dark mode with design tokens.',
  example: 'src/examples/22-responsive-css/pricing.css',
  concept: `
Responsive CSS makes one page work on a phone, a tablet and a wide monitor.

  - Mobile first: write the base styles for small screens, then ADD to them for wider screens with
    @media (min-width: ...). Avoid fixed pixel widths; let content and the container decide.
  - CSS Grid lays out rows AND columns (grid-template-columns: repeat(3, 1fr)); flexbox is best for a
    single row or column of items.
  - Units: rem (relative to the root font size) for spacing and breakpoints, % and fr for shares of space,
    clamp(min, preferred, max) for fluid sizes.
  - The cascade: when rules conflict, the more specific selector wins; equal specificity means the later
    rule wins. !important skips all of that and starts an arms race. Keep selectors short and flat.
  - Design tokens: name colours and spacing once as custom properties (--bg, --text). Dark mode then only
    redefines the tokens inside @media (prefers-color-scheme: dark).
`,
  task: `
The board overview below the task board (board-columns) only looks right on a 960px-wide screen.
Fix src/components/board-columns/board-columns.css (the .tsx does not need to change):

1. Mobile first: remove the fixed pixel widths and the max-width media query. One column by default.
2. CSS Grid: make .columns a grid with a gap, and switch to three equal columns in a min-width media query.
3. Specificity: remove every !important and the long selectors. Use one class per selector (.title, .card,
   .blocked) so the order of rules decides.
4. Dark mode: define the colours as custom properties on :host (at least --bg, --text, --surface), use
   var(...) everywhere else, and redefine them inside @media (prefers-color-scheme: dark).

Check it with npm start and your browser's device toolbar (phone sizes), and switch your OS or DevTools
to dark mode (Rendering panel, "Emulate CSS media feature prefers-color-scheme").
`,
  hints: [
    'Open src/examples/22-responsive-css/pricing.css. It is a pricing table built mobile-first with Grid, tokens, dark mode and flat selectors.',
    '1 and 2: .columns { display: grid; gap: var(--space); } then @media (min-width: 48rem) { .columns { grid-template-columns: repeat(3, 1fr); } }, and delete width: 960px / width: 300px. 3: replace ":host .columns .column h2.title" with ".title" and drop the duplicate rule. 4: put --bg, --surface, --text, --accent on :host and use var(--bg) etc.',
    '4: @media (prefers-color-scheme: dark) { :host { --bg: #18181b; --surface: #27272a; --text: #f4f4f5; --accent: #60a5fa; } }  Hex colours should only appear in lines that start with --.',
  ],
  checks: [
    {
      name: 'Mobile first, no fixed pixel widths',
      run: async ({ src }) => {
        const css = await src(FILE);
        if (/@media[^{]*max-width/.test(css)) return 'There is still a max-width media query. Start from the small-screen layout and add min-width queries for bigger screens.';
        if (!/@media[^{]*min-width/.test(css)) return 'Add a min-width media query for wider screens.';
        const fixed = parseRules(css).flatMap(r => declarations(r.body)).find(d => /^(min-)?width$/.test(d.prop) && /\d{3,}px/.test(d.value));
        return !fixed || `"${fixed.prop}: ${fixed.value}" is a fixed width that overflows a phone. Let the grid size the columns.`;
      },
    },
    {
      name: '.columns is a grid with three columns on wide screens',
      run: async ({ src }) => {
        const rules = parseRules(await src(FILE));
        const base = rules.filter(r => r.selector === '.columns' && !r.media).flatMap(r => declarations(r.body));
        if (!base.some(d => d.prop === 'display' && d.value === 'grid')) return 'The base .columns rule (outside any media query) should have display: grid.';
        if (!base.some(d => /^(gap|grid-gap)$/.test(d.prop))) return 'Give .columns a gap.';
        if (base.some(d => d.prop === 'grid-template-columns' && !/^1fr$/.test(d.value))) return 'On small screens there should be one column: set grid-template-columns only inside the min-width query.';
        const wide = rules.filter(r => r.selector === '.columns' && /min-width/.test(r.media ?? '')).flatMap(r => declarations(r.body));
        const cols = wide.find(d => d.prop === 'grid-template-columns');
        if (!cols) return 'Inside the min-width media query, set grid-template-columns on .columns.';
        return /repeat\(\s*3\s*,\s*(1fr|minmax\([^)]*\))\s*\)|^(1fr\s+){2}1fr$/.test(cols.value) || `Expected three equal columns, like repeat(3, 1fr), got "${cols.value}".`;
      },
    },
    {
      name: 'No !important and no long selectors',
      run: async ({ src }) => {
        const css = await src(FILE);
        if (/!important/.test(css)) return 'Remove every !important.';
        for (const rule of parseRules(css)) {
          for (const selector of rule.selector.split(',').map(s => s.trim())) {
            const [ids, classes, elements] = specificity(selector);
            if (ids > 0) return `"${selector}" uses an id selector. Use a class.`;
            if (classes > 1 || elements > 1 || classes + elements > 2) return `"${selector}" is more specific than it needs to be. One class (like .title) is enough inside a component.`;
          }
        }
        return true;
      },
    },
    {
      name: 'Dark mode swaps design tokens',
      run: async ({ src }) => {
        const rules = parseRules(await src(FILE));
        const tokens = rules.filter(r => r.selector === ':host' && !r.media).flatMap(r => declarations(r.body)).filter(d => d.prop.startsWith('--'));
        for (const name of ['--bg', '--text', '--surface']) {
          if (!tokens.some(d => d.prop === name)) return `Define ${name} on :host.`;
        }
        const dark = rules.filter(r => r.selector === ':host' && /prefers-color-scheme:\s*dark/.test(r.media ?? '')).flatMap(r => declarations(r.body));
        if (dark.filter(d => d.prop.startsWith('--')).length < 3) return 'Inside @media (prefers-color-scheme: dark), redefine at least three of the colour tokens on :host.';
        const hardCoded = rules.flatMap(r => declarations(r.body)).find(d => !d.prop.startsWith('--') && /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(d.value));
        return !hardCoded || `"${hardCoded.prop}: ${hardCoded.value}" is a hard-coded colour. Use a token like var(--text), so dark mode can change it.`;
      },
    },
  ],
  takeaway: `
Mobile-first layouts, Grid for two-dimensional layout, low and flat specificity, and design tokens are how
real design systems stay maintainable. The same token approach powers themes, brand colours and accessibility
modes like high contrast, without rewriting a single component rule.
`,
};
