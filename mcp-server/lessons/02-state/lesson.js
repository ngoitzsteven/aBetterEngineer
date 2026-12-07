const FILE = 'src/components/task-board/task-board.tsx';

export default {
  id: 'state',
  title: 'State and immutability',
  summary: 'Make the UI re-render when data changes, by using @State and replacing data instead of mutating it.',
  example: 'src/examples/02-state/shopping-cart.tsx',
  concept: `
State is data that belongs to a component and changes over time. When state changes, the component must render
again so the screen matches the data.

In Stencil you mark state with @State(). Stencil re-renders when you ASSIGN a new value to a @State field. It
compares by reference: if you change something inside an array or object (push, splice, task.done = true) the
reference is the same, so Stencil cannot tell anything changed.

That is why UI code favours immutable updates: build a new array or object with the change and assign it.
  - add:    this.items = [...this.items, newItem]
  - update: this.items = this.items.map(i => (i.id === id ? { ...i, done: !i.done } : i))
  - remove: this.items = this.items.filter(i => i.id !== id)
`,
  task: `
In src/components/task-board/task-board.tsx adding a task or ticking a checkbox does nothing visible.

1. Make \`tasks\` component state so changes trigger a render.
2. Rewrite onTaskAdded and onTaskToggled so they assign a NEW array instead of mutating the existing one.
   src/utils/tasks.ts already has a pure helper that toggles a task by id.
Test it in the browser: add a task and tick a box. The "remaining" count should update too.
`,
  hints: [
    'Compare `tasks` with the other fields in the class (`filter`, `loading`). What do they have that it does not?',
    'Add @State() before tasks. Then replace `.push(...)` with spread syntax, and replace the find-and-mutate with toggleTask from ../../utils/tasks.',
    'this.tasks = [...this.tasks, createTask(this.tasks, event.detail)];  and  this.tasks = toggleTask(this.tasks, event.detail);  (remember to import toggleTask).',
  ],
  checks: [
    {
      name: '`tasks` is declared with @State()',
      run: async ({ src }) => /@State\(\s*\)\s*tasks\s*[:=]/.test(await src(FILE)) || 'Mark tasks with @State().',
    },
    {
      name: 'Adding a task assigns a new array',
      run: async ({ method }) => {
        const body = await method(FILE, 'onTaskAdded');
        if (/\.(push|unshift|splice)\(/.test(body)) return 'onTaskAdded still mutates the array with push/unshift/splice.';
        return /this\.tasks\s*=/.test(body) || 'onTaskAdded should assign a new array to this.tasks.';
      },
    },
    {
      name: 'Toggling a task assigns a new array without mutating',
      run: async ({ method }) => {
        const body = await method(FILE, 'onTaskToggled');
        if (/\.done\s*=[^=]/.test(body)) return 'onTaskToggled still changes task.done in place.';
        return /this\.tasks\s*=/.test(body) || 'onTaskToggled should assign a new array to this.tasks.';
      },
    },
  ],
  takeaway: `
"Change the data, the UI follows" only works if the framework can see the change. Assigning new values
(immutability) makes changes cheap to detect, easy to debug, and safe: no other part of the app is surprised by
an object changing under it. You will meet the same rule in React (setState), Redux, Angular OnPush and more.
`,
};
