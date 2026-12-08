// HTML pages the API serves (a printable task). Every value from users is escaped before it goes into
// the HTML, so a title like <img src=x onerror=...> shows as text instead of running as code.

/** Replaces the characters that mean something in HTML with their entities. */
export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** A printable page for one task. */
export function renderTaskPage(task) {
  const tags = task.tags.map(tag => `<li>${escapeHtml(tag)}</li>`).join('');
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>${escapeHtml(task.title)}</title>
    <style>body { font: 16px system-ui, sans-serif; margin: 2rem; } .done { text-decoration: line-through; }</style>
  </head>
  <body>
    <h1 class="${task.completed ? 'done' : ''}">${escapeHtml(task.title)}</h1>
    <p>Priority ${task.priority}${task.completed ? ', done' : ''}</p>
    <ul>${tags}</ul>
  </body>
</html>
`;
}

/**
 * A Content-Security-Policy: the browser refuses any script, image, font or connection the policy does not
 * list. This page needs nothing but its inline style, so even if escaping were missed, injected script would not run.
 */
export const PAGE_CSP = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
