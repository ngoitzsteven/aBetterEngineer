// Small helpers for plain node:http: JSON responses, reading JSON bodies, and errors with a status code.

/** An error that should become an HTTP response with this status, instead of a 500. */
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

/** Sends `body` as JSON with the given status. Pass no body for 204 No Content. */
export function sendJson(res, status, body, headers = {}) {
  if (body === undefined) {
    res.writeHead(status, headers);
    res.end();
    return;
  }
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(JSON.stringify(body));
}

/** The one error shape every endpoint uses: { "error": { "message": "...", "details": ... } } */
export function sendError(res, status, message, details) {
  sendJson(res, status, { error: details === undefined ? { message } : { message, details } });
}

/**
 * Reads and parses a JSON request body. A request body arrives as a stream of chunks.
 * Throws HttpError 413 if it is too large and 400 if it is not valid JSON.
 */
export async function readJson(req, limitBytes = 100_000) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limitBytes) throw new HttpError(413, `Request body is larger than ${limitBytes} bytes`);
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  if (text.trim() === '') return undefined;
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Request body is not valid JSON');
  }
}
