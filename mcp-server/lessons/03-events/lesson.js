const ITEM = 'src/components/task-item/task-item.tsx';
const BOARD = 'src/components/task-board/task-board.tsx';

export default {
  id: 'events',
  title: 'Events: child to parent',
  summary: 'Let a child component tell its parent something happened, with @Event and @Listen.',
  example: 'src/examples/03-events/star-rating.tsx and src/examples/03-events/rating-panel.tsx',
  concept: `
Props carry data down. Events carry messages up.

A child should not change data it does not own. When the user ticks a checkbox in <task-item>, the item does not
edit the task. It announces "task 3 was toggled" and the owner of the data (<task-board>) decides what to do.

In Stencil:
  - the child declares  @Event() somethingHappened: EventEmitter<T>;  and calls  this.somethingHappened.emit(value)
  - the parent listens with  @Listen('somethingHappened')  on a method, or  onSomethingHappened={...}  in JSX
  - the value arrives as event.detail

These are real DOM CustomEvents, so they bubble and work with plain JavaScript too.
`,
  task: `
Ticking a checkbox does nothing.

1. In src/components/task-item/task-item.tsx, declare a \`taskToggled\` event that carries the task id (a number),
   and emit it when the checkbox changes.
2. In src/components/task-board/task-board.tsx, listen for \`taskToggled\` and update the tasks state with a new
   array (lesson 2). Use the toggleTask helper from src/utils/tasks.ts.
`,
  hints: [
    'Look at src/components/task-form/task-form.tsx: it already emits a taskAdded event, and task-board already listens to it. Copy that pattern.',
    'Child: `@Event() taskToggled: EventEmitter<number>;` and `onChange={() => this.taskToggled.emit(this.task.id)}`. Parent: a method decorated with `@Listen(\'taskToggled\')` that receives `event: CustomEvent<number>`.',
    "In task-board: @Listen('taskToggled') onTaskToggled(event: CustomEvent<number>) { this.tasks = toggleTask(this.tasks, event.detail); }  Import toggleTask, and in task-item import Event and EventEmitter from @stencil/core.",
  ],
  checks: [
    {
      name: 'task-item declares a taskToggled event',
      run: async ({ src }) => /@Event\([^)]*\)\s*taskToggled\s*!?:\s*EventEmitter/.test(await src(ITEM)) || 'Declare `@Event() taskToggled: EventEmitter<number>;` in task-item.tsx.',
    },
    {
      name: 'task-item emits the task id when the checkbox changes',
      run: async ({ src }) => {
        const s = await src(ITEM);
        if (!/onChange=/.test(s)) return 'Add an onChange handler to the checkbox.';
        return /taskToggled\.emit\(\s*this\.task\.id\s*\)/.test(s) || 'Call this.taskToggled.emit(this.task.id).';
      },
    },
    {
      name: 'task-board listens for taskToggled and updates state immutably',
      run: async ({ src }) => {
        const s = await src(BOARD);
        if (!/@Listen\(\s*['"]taskToggled['"]/.test(s) && !/onTaskToggled=/.test(s)) return "Add @Listen('taskToggled') to a method in task-board.tsx.";
        return /this\.tasks\s*=\s*toggleTask\(/.test(s) || /this\.tasks\s*=\s*this\.tasks\.map\(/.test(s) || 'Assign a new array, for example this.tasks = toggleTask(this.tasks, event.detail).';
      },
    },
  ],
  takeaway: `
"Data down, events up" keeps ownership clear: exactly one component owns each piece of state, and everyone else
asks it to change. When a bug changes data unexpectedly, there is only one place to look.
`,
};
