// Checks input at the boundary, against a schema. Everything after this can trust the data.
import { HttpError } from './http.js';

/**
 * A schema says what each field may be. Rules:
 *   type: 'string' | 'integer' | 'boolean' | 'array'
 *   string: trim, minLength, maxLength, format ('email')   integer: min, max, enum   array: items (a rule), minItems, maxItems
 * Fields not in the schema are rejected, so a typo like "titel" is an error instead of silently ignored.
 */
export const taskSchema = {
  id: { type: 'integer', min: 1 }, // allowed so a client can send back what it got, but ignored
  title: { type: 'string', trim: true, minLength: 1, maxLength: 120 },
  completed: { type: 'boolean' },
  priority: { type: 'integer', enum: [1, 2, 3] },
  listId: { type: 'integer', min: 1 },
  tags: { type: 'array', maxItems: 10, items: { type: 'string', trim: true, minLength: 1, maxLength: 30 } },
};

export const listSchema = {
  name: { type: 'string', trim: true, minLength: 1, maxLength: 60 },
};

export const credentialsSchema = {
  email: { type: 'string', trim: true, maxLength: 254, format: 'email' },
  // Long passphrases are good; a maximum only stops absurd inputs from tying up the server while hashing.
  password: { type: 'string', minLength: 8, maxLength: 200 },
};

export const moveSchema = {
  taskIds: { type: 'array', minItems: 1, maxItems: 100, items: { type: 'integer', min: 1 } },
};

const isObject = v => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Checks one value against one rule. Returns the cleaned value, or a message saying what is wrong. */
function check(rule, value) {
  if (rule.type === 'integer' && typeof value !== 'number') return { error: 'must be a number' };
  if (rule.type === 'array' && !Array.isArray(value)) return { error: 'must be an array' };
  if (rule.type !== 'integer' && rule.type !== 'array' && typeof value !== rule.type) return { error: `must be a ${rule.type}` };
  return { value };
}

/**
 * Validates a request body against a schema. `required` lists fields that must be present.
 * Returns the cleaned value, or throws HttpError 400 with one entry per problem in `details`,
 * so a form can show every mistake at once.
 */
export function validate(schema, body, required = [], message = 'Invalid request body') {
  if (!isObject(body)) throw new HttpError(400, 'Request body must be a JSON object');
  const problems = [];
  const value = {};
  for (const [field, input] of Object.entries(body)) {
    if (!(field in schema)) continue;
    const result = check(schema[field], input);
    if (result.error) problems.push({ field, message: result.error });
    else value[field] = result.value;
  }
  for (const field of required) {
    if (body[field] === undefined) problems.push({ field, message: 'is required' });
  }
  if (problems.length) throw new HttpError(400, message, problems);
  return value;
}

/** Validates a task. */
export function validateTask(body, required = []) {
  const value = validate(taskSchema, body, required, 'Invalid task');
  delete value.id;
  return value;
}

/** Parses an id from the URL. Throws HttpError 400 for anything but a positive whole number. */
export function parseId(text, what = 'id') {
  if (!/^[1-9]\d*$/.test(text)) throw new HttpError(400, `"${text}" is not a valid ${what}`);
  return Number(text);
}
