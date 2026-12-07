const ITEM = 'src/components/task-item/task-item.css';
const BOARD = 'src/components/task-board/task-board.css';

/** Returns the declarations inside the first rule whose selector matches `selector` (a RegExp). */
async function rule(src, file, selector) {
  const css = await src(file);
  const re = new RegExp(`(^|[}\\s])${selector.source}\\s*\\{([^}]*)\\}`, 'm');
  const m = re.exec(css);
  return m ? m[2] : null;
}

export default {
  id: 'styling',
  title: 'Styling: Shadow DOM, flexbox and custom properties',
  summary: 'Lay out rows with flexbox, style states, and share values with CSS custom properties.',
  example: 'src/examples/05-styling/profile-card.css',
  concept: `
Each component here uses Shadow DOM (shadow: true). Its CSS is scoped: styles inside cannot leak out, and page
styles cannot leak in. Two consequences:

- :host targets the component's own element. Custom elements are display: inline by default, so most components
  set :host { display: block; }.
- To let values cross the shadow boundary on purpose, use CSS custom properties (variables). They DO inherit
  through shadow roots: define --muted-color on a parent, read it with var(--muted-color, fallback) in a child.

Flexbox lays out items in one direction. display: flex on a container, gap for spacing, align-items to line
things up vertically, and margin-left: auto to push one item to the far end.
`,
  task: `
1. src/components/task-item/task-item.css
   - Make the host element a block.
   - Make each <li> a flex row: checkbox, label and priority vertically centred with a gap between them.
   - Push .priority to the right edge.
   - Strike through the label of a done task (li.done label) and grey it out.
   - Use var(--muted-color, #777) for the grey instead of hard-coding it.
2. src/components/task-board/task-board.css
   - Define --muted-color on :host, and use it for .remaining.
   - Lay the filter buttons in <nav> out in a row with a gap.
Check the result in the browser as you go.
`,
  hints: [
    'You need: display: block on :host, display: flex + gap + align-items on li, margin-left: auto on .priority, and text-decoration: line-through for done tasks.',
    'In task-board.css add --muted-color: #777; inside :host { }. In task-item.css write color: var(--muted-color, #777). The value is inherited through the shadow boundary.',
    'task-item.css:  :host { display: block; }  li { display: flex; align-items: center; gap: 0.5rem; ... }  li.done label { text-decoration: line-through; color: var(--muted-color, #777); }  .priority { margin-left: auto; color: var(--muted-color, #777); }',
  ],
  checks: [
    {
      name: 'task-item host is display: block',
      run: async ({ src }) => /display\s*:\s*block/.test((await rule(src, ITEM, /:host/)) ?? '') || 'Add :host { display: block; } to task-item.css.',
    },
    {
      name: 'Task rows use flexbox with a gap',
      run: async ({ src }) => {
        const r = (await rule(src, ITEM, /li/)) ?? '';
        if (!/display\s*:\s*flex/.test(r)) return 'Set display: flex on li.';
        if (!/align-items\s*:\s*center/.test(r)) return 'Vertically centre the row with align-items: center.';
        return /gap\s*:/.test(r) || 'Add a gap between the items in li.';
      },
    },
    {
      name: 'Priority is pushed to the right',
      run: async ({ src }) => /margin-left\s*:\s*auto/.test((await rule(src, ITEM, /\.priority/)) ?? '') || 'Use margin-left: auto on .priority.',
    },
    {
      name: 'Done tasks are struck through and muted',
      run: async ({ src }) => {
        const r = (await rule(src, ITEM, /li\.done\s+label/)) ?? '';
        if (!/text-decoration\s*:\s*line-through/.test(r)) return 'Add a li.done label rule with text-decoration: line-through.';
        return /var\(\s*--muted-color/.test(r) || 'Colour done labels with var(--muted-color, #777).';
      },
    },
    {
      name: 'Muted colour is a custom property defined on the board',
      run: async ({ src }) => {
        const host = (await rule(src, BOARD, /:host/)) ?? '';
        if (!/--muted-color\s*:/.test(host)) return 'Define --muted-color inside :host in task-board.css.';
        return /var\(\s*--muted-color/.test((await rule(src, BOARD, /\.remaining/)) ?? '') || 'Use var(--muted-color) for .remaining.';
      },
    },
    {
      name: 'Filter buttons sit in a row with a gap',
      run: async ({ src }) => {
        const r = (await rule(src, BOARD, /nav/)) ?? '';
        return (/display\s*:\s*flex/.test(r) && /gap\s*:/.test(r)) || 'Give nav display: flex and a gap.';
      },
    },
  ],
  takeaway: `
Encapsulated styles stop one component's CSS from breaking another, which matters as an app grows. Custom
properties give you a controlled way to theme across those boundaries: design systems are built on exactly this.
`,
};
