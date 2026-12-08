# Example for lesson 25: Writing documentation

Documentation for a small weather widget library, showing each kind from the lesson.

## 1. A README that gets someone running

```md
# weather-widget

Shows the current weather for a city. A Stencil web component, works in any page.

## Requirements
- Node.js 22 or newer
- A free API key from the weather service (sign up at their website)

## Getting started
    npm install
    cp .env.example .env      # then put your API key in .env
    npm start                 # opens http://localhost:3333

## Usage
    <weather-widget city="Lisbon" units="metric"></weather-widget>

## Configuration
| Variable | Default | What it does |
|---|---|---|
| WEATHER_API_KEY | (none, required) | Your API key |
| CACHE_MINUTES | 10 | How long results are reused |

## Development
    npm test         # unit tests
    npm run build    # production build in www/
```

What makes it work: every command in the order it must run, the one manual step (the API key) called out,
a copy-and-paste usage example, and every setting with its default. Test it by following it on a fresh clone.

## 2. Doc comments (TSDoc)

```ts
/**
 * Converts a temperature for display, rounded to whole degrees.
 *
 * @param celsius - The temperature from the API, always in Celsius.
 * @param units - `'metric'` keeps Celsius, `'imperial'` converts to Fahrenheit.
 * @returns The rounded number with its unit, like `"21°C"` or `"70°F"`.
 * @example
 * formatTemp(21.4, 'imperial'); // "71°F"
 */
export function formatTemp(celsius: number, units: 'metric' | 'imperial'): string {
  return units === 'imperial' ? `${Math.round(celsius * 1.8 + 32)}°F` : `${Math.round(celsius)}°C`;
}
```

Your editor shows this when anyone hovers `formatTemp`, so they never need to open the file.
Describe the contract (inputs, output, edge cases, errors), not the implementation.

## 3. Comments: why, not what

Before:

```ts
// set retries to 3
const retries = 3;
// loop
for (let i = 0; i < retries; i++) {
  // wait
  await sleep(2 ** i * 500);
}
```

After:

```ts
// The weather service rate-limits bursts; three tries with backoff (0.5s, 1s, 2s) gets through a
// limit without making the widget feel stuck.
const retries = 3;
for (let i = 0; i < retries; i++) {
  await sleep(2 ** i * 500);
}
```

Good comments record what the code cannot say: reasons, constraints, traps, links to an issue or spec.
If a comment only restates the line below it, delete it, or rename things until the code says it.

## 4. An architecture decision record (ADR)

`docs/adr/0003-cache-in-memory.md`:

```md
# 0003: Cache weather results in memory

## Status
Accepted (2026-03-02)

## Context
Every widget on a page called the API separately. Pages with 5 widgets used 5x our quota.

## Decision
Keep results in an in-memory Map keyed by city, for CACHE_MINUTES. Considered: localStorage (survives reloads,
but stale data across days and harder to clear), and a server-side proxy (best, but we have no server).

## Consequences
One API call per city per 10 minutes, however many widgets. Each page load starts empty, so the first
render still waits for the API. If we add a server later, revisit this (see 0001).
```

ADRs are short, dated, and never edited after the fact: a new decision gets a new ADR that supersedes the old one.

## Writing for your reader

| Reader | Needs | Where |
|---|---|---|
| New teammate | Steps to run it, how the parts fit | README, CONTRIBUTING |
| Someone calling your code | Inputs, outputs, errors, an example | Doc comments, API docs |
| Someone changing your code | Why it is this way, what to watch out for | Comments, ADRs, commit messages |
