const FILE = 'src/components/task-form/task-form.tsx';

export default {
  id: 'forms',
  title: 'Forms and user input',
  summary: 'Handle typing and submitting: controlled inputs, preventDefault, validation and feedback.',
  example: 'src/examples/04-forms/newsletter-form.tsx',
  concept: `
Forms are how users give data to your app. Three ideas cover most of it:

1. Controlled input. The component state is the source of truth. The input shows value={this.text} and an
   onInput handler copies what the user types into state. Now you can read, validate or clear it from code.

2. Submit handling. A <form> submit makes the browser navigate (reload the page) by default. In a single page app
   you call event.preventDefault() first and handle the data yourself. Using a real <form> with a
   <button type="submit"> also gives you "press Enter to submit" for free.

3. Validation and feedback. Never trust input: trim whitespace, reject empty values, and tell the user what went
   wrong in a way screen readers announce (role="alert").
`,
  task: `
In src/components/task-form/task-form.tsx:
1. Add an input handler that stores the typed value in \`this.text\`, and bind the input's value to it.
2. In handleSubmit, prevent the page reload.
3. Trim the title. If it is empty, set \`this.error\` to a helpful message and do not emit.
4. After a successful submit, emit the trimmed title, clear the input and clear the error.
`,
  hints: [
    'Two event handlers matter here: one for typing (onInput) and one for submitting (onSubmit). The submit handler receives the event object as its argument.',
    'private handleInput = (event: Event) => { this.text = (event.target as HTMLInputElement).value; }  and use <input value={this.text} onInput={this.handleInput} />.',
    "private handleSubmit = (event: Event) => { event.preventDefault(); const title = this.text.trim(); if (!title) { this.error = 'Please enter a task title.'; return; } this.taskAdded.emit(title); this.text = ''; this.error = ''; };",
  ],
  checks: [
    {
      name: 'Input is controlled (value and onInput)',
      run: async ({ src }) => {
        const s = await src(FILE);
        if (!/onInput=\{/.test(s)) return 'Add an onInput handler to the <input>.';
        if (!/value=\{\s*this\.text\s*\}/.test(s)) return 'Bind the input with value={this.text}.';
        return /this\.text\s*=\s*\(?\s*(event|e|ev)\.(target|currentTarget)/.test(s) || /this\.text\s*=.*\.value/.test(s) || 'The input handler should copy the input value into this.text.';
      },
    },
    {
      name: 'Submit does not reload the page',
      run: async ({ method }) => /\.preventDefault\(\)/.test(await method(FILE, 'handleSubmit')) || 'Call event.preventDefault() in handleSubmit.',
    },
    {
      name: 'Empty titles are rejected with an error message',
      run: async ({ method }) => {
        const body = await method(FILE, 'handleSubmit');
        if (!/\.trim\(\)/.test(body)) return 'Trim the title so "   " counts as empty.';
        return /this\.error\s*=\s*['"`][^'"`]+/.test(body) || 'Set this.error to a message when the title is empty.';
      },
    },
    {
      name: 'Emits the trimmed title, then clears the form',
      run: async ({ method }) => {
        const body = await method(FILE, 'handleSubmit');
        if (/taskAdded\.emit\(\s*this\.text\s*\)/.test(body)) return 'Emit the trimmed title, not the raw this.text.';
        if (!/taskAdded\.emit\(/.test(body)) return 'Emit taskAdded with the title.';
        if (!/this\.text\s*=\s*['"`]{2}/.test(body)) return "Clear the input after submit with this.text = ''.";
        return /this\.error\s*=\s*['"`]{2}/.test(body) || "Clear the error after a successful submit with this.error = ''.";
      },
    },
  ],
  takeaway: `
Most real bugs in forms come from the UI and the data disagreeing. Making state the single source of truth, and
validating at the edge before data enters your app, removes that whole class of bugs. Back ends repeat the same
validation because the client can always be bypassed.
`,
};
