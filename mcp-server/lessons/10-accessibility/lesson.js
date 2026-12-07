const BOARD = 'src/components/task-board/task-board.tsx';
const FORM = 'src/components/task-form/task-form.tsx';

export default {
  id: 'accessibility',
  title: 'Accessibility and semantic HTML',
  summary: 'Use the right HTML elements so the app works with a keyboard and a screen reader.',
  example: 'src/examples/10-accessibility/toolbar-example.tsx',
  concept: `
Semantic HTML means using the element that matches the meaning: <button> for actions, <a> for navigation,
<h1> for the page heading, <main> and <nav> for regions, <label> for form fields.

You get a lot for free when you do:
  - <button> is focusable with Tab and activates with Enter and Space. A <div onClick> or <span onClick> does none
    of that, so keyboard users cannot use it.
  - A <label htmlFor="id"> gives an input an accessible name, and clicking the label focuses the input. A
    placeholder is NOT a label: it disappears when you type and is often not announced.
  - Headings and landmarks (<main>, <nav>) let screen reader users jump around the page.
  - aria-pressed tells assistive tech that a button is a toggle and whether it is on. role="alert" announces
    errors as soon as they appear.

Rule of thumb: reach for native elements first, and only add ARIA when no element fits.
Try it: unplug your mouse and use the app with Tab, Enter and Space.
`,
  task: `
1. src/components/task-form/task-form.tsx
   - Give the input a visible <label> connected by id (id "new-task").
   - Replace the clickable <div> with a real submit button, so Enter and Space work and the form's onSubmit runs.
   - Make the error message announce itself with role="alert".
2. src/components/task-board/task-board.tsx
   - Use <h1> for the title, <main> as the wrapper, and <nav aria-label="Filter tasks"> for the filters.
   - Make each filter a <button type="button"> with aria-pressed showing whether it is the active filter.
   - Make the load error announce itself with role="alert".
`,
  hints: [
    'Search both files for <div and <span with onClick: each one is an action that should be a <button>. Then look for text that acts as a heading or a label.',
    'Form: <label htmlFor="new-task">New task</label><input id="new-task" ... /> and <button type="submit">Add</button> (no onClick needed: the form onSubmit handles it). Board: <button type="button" aria-pressed={String(this.filter === filter)} onClick={...}>.',
    'Board render: <main><h1>Task Board</h1><task-form /><nav aria-label="Filter tasks">...buttons...</nav><ul>...</ul>...</main>. Errors: <p role="alert">...</p> in both files.',
  ],
  checks: [
    {
      name: 'Form input has a connected <label>',
      run: async ({ src }) => {
        const s = await src(FORM);
        if (!/<label[^>]*htmlFor=["{]?['"]?new-task/.test(s)) return 'Add <label htmlFor="new-task"> to the form.';
        return /<input[^>]*id=["']new-task["']/.test(s) || 'Give the input id="new-task" so the label points at it.';
      },
    },
    {
      name: 'Form submits with a real button',
      run: async ({ src }) => {
        const s = await src(FORM);
        if (/<(div|span)[^>]*onClick/.test(s)) return 'There is still a clickable <div> or <span>. Use a <button>.';
        return /<button[^>]*type=["']submit["']/.test(s) || 'Add <button type="submit">.';
      },
    },
    {
      name: 'Form error uses role="alert"',
      run: async ({ src }) => /role=["']alert["']/.test(await src(FORM)) || 'Add role="alert" to the error message.',
    },
    {
      name: 'Board uses <main>, <h1> and a labelled <nav>',
      run: async ({ src }) => {
        const s = await src(BOARD);
        if (!/<h1[\s>]/.test(s)) return 'Use <h1> for "Task Board".';
        if (!/<main[\s>]/.test(s)) return 'Wrap the board in <main>.';
        return /<nav[^>]*aria-label=/.test(s) || 'Wrap the filters in <nav aria-label="Filter tasks">.';
      },
    },
    {
      name: 'Filters are toggle buttons',
      run: async ({ src, method }) => {
        const s = await src(BOARD);
        if (/<(div|span)[^>]*onClick/.test(s)) return 'There is still a clickable <div> or <span>. Use a <button>.';
        const r = await method(BOARD, 'renderFilterButton');
        if (!/<button[^>]*type=["']button["']/.test(r)) return 'Render each filter as <button type="button">.';
        return /aria-pressed=/.test(r) || 'Add aria-pressed to show which filter is active.';
      },
    },
    {
      name: 'Load error uses role="alert"',
      run: async ({ src }) => /role=["']alert["']/.test(await src(BOARD)) || 'Add role="alert" to the "Could not load tasks" message.',
    },
  ],
  takeaway: `
Around one in six people live with a disability, and many more use a keyboard, a small screen or a slow device.
Semantic HTML is the cheapest accessibility win there is, it is often a legal requirement, and it also makes
your app easier to test and automate (tools find elements by role and label, just like screen readers do).
`,
};
