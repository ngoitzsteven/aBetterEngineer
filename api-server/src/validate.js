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
  done: { type: 'boolean' }, // the old name of completed, still accepted (see validateTask)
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
  switch (rule.type) {
    case 'string': {
      if (typeof value !== 'string') return { error: 'must be a string' };
      const text = rule.trim ? value.trim() : value;
      if (rule.minLength !== undefined && text.length < rule.minLength) return { error: rule.minLength === 1 ? 'must not be empty' : `must be at least ${rule.minLength} characters` };
      if (rule.maxLength !== undefined && text.length > rule.maxLength) return { error: `must be at most ${rule.maxLength} characters` };
      if (rule.format === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return { error: 'must be an email address' };
      return { value: text };
    }
    case 'integer': {
      if (!Number.isInteger(value)) return { error: 'must be a whole number' };
      if (rule.enum && !rule.enum.includes(value)) return { error: `must be one of ${rule.enum.join(', ')}` };
      if (rule.min !== undefined && value < rule.min) return { error: `must be at least ${rule.min}` };
      if (rule.max !== undefined && value > rule.max) return { error: `must be at most ${rule.max}` };
      return { value };
    }
    case 'boolean':
      return typeof value === 'boolean' ? { value } : { error: 'must be true or false' };
    case 'array': {
      if (!Array.isArray(value)) return { error: 'must be an array' };
      if (rule.minItems !== undefined && value.length < rule.minItems) return { error: `must have at least ${rule.minItems} item(s)` };
      if (rule.maxItems !== undefined && value.length > rule.maxItems) return { error: `must have at most ${rule.maxItems} items` };
      const items = [];
      for (const [i, item] of value.entries()) {
        const result = check(rule.items, item);
        if (result.error) return { error: `item ${i} ${result.error}` };
        items.push(result.value);
      }
      return { value: items };
    }
    default:
      throw new Error(`Unknown schema type ${rule.type}`);
  }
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
    if (!(field in schema)) {
      problems.push({ field, message: 'is not a known field' });
      continue;
    }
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

/**
 * Validates a task. `done` was renamed to `completed`, but older clients (like the task board) still
 * send done, so both are accepted: done is copied to completed. Sending both with different values is an error.
 */
export function validateTask(body, required = []) {
  const renamed = isObject(body) && body.done !== undefined && body.completed === undefined ? { ...body, completed: body.done } : body;
  const value = validate(taskSchema, renamed, required, 'Invalid task');
  if (value.done !== undefined && value.done !== value.completed) {
    throw new HttpError(400, 'Invalid task', [{ field: 'done', message: 'is the old name of completed: send one or the other' }]);
  }
  delete value.done;
  delete value.id;
  return value;
}

/** Parses an id from the URL. Throws HttpError 400 for anything but a positive whole number. */
export function parseId(text, what = 'id') {
  if (!/^[1-9]\d*$/.test(text)) throw new HttpError(400, `"${text}" is not a valid ${what}`);
  return Number(text);
}
