export default {
  id: 'props',
  title: 'Components and props',
  summary: 'Pass data from a parent component into a child with @Prop and render it.',
  example: 'src/examples/01-props/user-card.tsx',
  concept: `
A component is a reusable piece of UI with its own markup, styles and logic. In Stencil a component is a class
decorated with @Component, and its render() method returns JSX describing what to show.

Data flows DOWN the tree through props. The parent decides what to show; the child only displays what it is
given. In Stencil you declare an input with the @Prop() decorator. Without it, the field is just a private class
member: the parent's value never reaches it.

Props should be treated as read-only inside the child. If the child needs to change something, it asks the
parent (lesson 3).
`,
  task: `
Open src/components/task-board/task-board.tsx and find where <task-item> is rendered. Notice what it passes in.

Then fix src/components/task-item/task-item.tsx:
1. Make \`task\` a real prop so the parent's value arrives.
2. Render the task's title, tick the checkbox when the task is done, and show its priority as "P1", "P2"...
3. Give each checkbox a unique id (based on the task id) so its <label> points at the right input.
4. Add the "done" CSS class to the <li> when the task is done (task-item.css already styles it).
`,
  hints: [
    'Look at how task-board passes data: <task-item task={task}>. What decorator tells Stencil that a field is an input from the parent?',
    'Add `@Prop() task: Task;` and import Prop from @stencil/core. Then use this.task.title, this.task.done and this.task.priority in render().',
    'Stencil accepts an object for class: <li class={{ done: this.task.done }}>. For the id: const inputId = `task-${this.task.id}`; then <input id={inputId} ... checked={this.task.done} /> and <label htmlFor={inputId}>.',
  ],
  checks: [
    {
      name: '`task` is declared with @Prop()',
      run: async ({ src }) => /@Prop\(\s*\)\s*(readonly\s+)?task\s*[:!?]/.test(await src('src/components/task-item/task-item.tsx')) || 'Declare `@Prop() task: Task;` in task-item.tsx.',
    },
    {
      name: 'Renders the task title',
      run: async ({ src }) => /this\.task\.title/.test(await src('src/components/task-item/task-item.tsx')) || 'render() should display this.task.title.',
    },
    {
      name: 'Checkbox reflects the done state',
      run: async ({ src }) => /checked=\{\s*this\.task\.done\s*\}/.test(await src('src/components/task-item/task-item.tsx')) || 'Set checked={this.task.done} on the checkbox.',
    },
    {
      name: 'Shows the priority',
      run: async ({ src }) => /this\.task\.priority/.test(await src('src/components/task-item/task-item.tsx')) || 'Show this.task.priority, for example as P1.',
    },
    {
      name: 'Checkbox id is unique per task',
      run: async ({ src }) => {
        const s = await src('src/components/task-item/task-item.tsx');
        return /this\.task\.id/.test(s.slice(s.indexOf('render()'))) && !/id="task"/.test(s) || 'Build the input id from this.task.id so every row has a different id.';
      },
    },
    {
      name: 'Done tasks get the "done" class',
      run: async ({ src }) => /class=\{\{\s*done\s*:\s*this\.task\.done/.test(await src('src/components/task-item/task-item.tsx')) || 'Use class={{ done: this.task.done }} on the <li>.',
    },
  ],
  takeaway: `
Props are a component's public inputs. Keeping data flowing one way (parent to child) makes UIs predictable: to
know why something shows on screen, you look up the tree at whoever passed it. Every framework (React, Vue,
Angular, Svelte) uses the same idea under a different name.
`,
};
