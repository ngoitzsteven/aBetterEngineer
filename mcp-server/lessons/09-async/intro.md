# Async data and error handling

## What it is
Front ends get data from servers over **HTTP**. Requests take time, so JavaScript handles them **asynchronously**: the code starts a request and keeps the page responsive while waiting.

- A **Promise** is a value that will arrive later (or fail).
- **async / await** lets you write Promise code top to bottom, like normal code.
- **fetch()** is the browser's built-in way to make HTTP requests.

## Why it matters
Networks are slow and unreliable. Every request can be slow, fail, or return an error. Good apps show a loading state, show the data, or explain what went wrong. Bad apps spin forever or show a blank page.

## A small example
```ts
export async function getWeather(city: string) {
  const response = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
  if (!response.ok) {
    throw new Error(`Weather request failed: ${response.status}`);
  }
  return response.json();
}
```
Using it in a component with all three states:
```tsx
@State() weather;
@State() loading = true;
@State() error = '';

async componentWillLoad() {
  try {
    this.weather = await getWeather('Paris');
  } catch (err) {
    this.error = (err as Error).message;
  } finally {
    this.loading = false;   // runs on success AND failure
  }
}
```
Important: `fetch` only rejects when the network fails. A **404 or 500 still resolves**, so you must check `response.ok`.

The full, commented worked example is in your project at `src/examples/09-async/weather-widget.tsx`. Run `npm start` and open http://localhost:3333/examples.html to see it running.

## Key terms
- **HTTP status code**: the server's result. 2xx success, 4xx client error (404 not found), 5xx server error.
- **response.ok**: `true` when the status is 200 to 299.
- **try / catch / finally**: run code, handle errors, then always clean up.
- **Lifecycle method**: a hook Stencil calls at set times. `componentWillLoad` runs once before the first render and can be async.

## Check your understanding
1. Does `fetch('/missing')` reject when the server answers 404?
2. What would the user see if `loading` were only set to `false` on success?
3. Why include the status code in the error message?

## Further reading
- MDN: Using the Fetch API https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
- MDN: async function https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function
- Stencil: Component lifecycle https://stenciljs.com/docs/component-lifecycle
