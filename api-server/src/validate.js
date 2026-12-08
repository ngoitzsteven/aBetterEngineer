// Checks request bodies at the boundary. Everything after this can trust the data.
import { HttpError } from './http.js';

const isObject = v => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Validates task fields. `required` lists the fields that must be present.
 * Returns the cleaned value, or throws HttpError 400 with one entry per problem in `details`.
 */
export function validateTask(body, required) {
  if (!isObject(body)) throw new HttpError(400, 'Request body must be a JSON object');
  const problems = [];
  const value = {};

  for (const field of required) {
    if (body[field] === undefined) problems.push({ field, message: 'is required' });
  }
  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim() === '') problems.push({ field: 'title', message: 'must be a non-empty string' });
    else if (body.title.trim().length > 120) problems.push({ field: 'title', message: 'must be at most 120 characters' });
    else value.title = body.title.trim();
  }
  if (body.priority !== undefined) {
    if (![1, 2, 3].includes(body.priority)) problems.push({ field: 'priority', message: 'must be 1, 2 or 3' });
    else value.priority = body.priority;
  }
  if (body.done !== undefined) {
    if (typeof body.done !== 'boolean') problems.push({ field: 'done', message: 'must be true or false' });
    else value.done = body.done;
  }
  const known = new Set(['title', 'priority', 'done', 'id']);
  for (const field of Object.keys(body)) {
    if (!known.has(field)) problems.push({ field, message: 'is not a known field' });
  }

  if (problems.length) throw new HttpError(400, 'Invalid task', problems);
  return value;
}

/** Parses an id from the URL. Throws HttpError 400 for anything but a positive whole number. */
export function parseId(text) {
  if (!/^[1-9]\d*$/.test(text)) throw new HttpError(400, `"${text}" is not a valid task id`);
  return Number(text);
}
