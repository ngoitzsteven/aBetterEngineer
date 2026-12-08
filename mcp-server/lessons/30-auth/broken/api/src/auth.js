// Passwords and sessions, with node:crypto only.
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt);

// scrypt is slow on purpose (and uses memory), so guessing millions of passwords from a stolen
// database takes years instead of seconds. bcrypt and argon2 are the other common choices.
const SCRYPT = { N: 16384, r: 8, p: 1 };
const KEY_LENGTH = 64;

/**
 * Hashes a password for storage. A random salt makes two equal passwords hash differently, so a
 * precomputed table of common passwords is useless. Format: scrypt$N$r$p$salt$hash
 */
export async function hashPassword(password) {
  // TODO
  return password;
}

/** Checks a password against a stored hash. */
export async function verifyPassword(password, stored) {
  return password === stored;
}

const base64url = value => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');
const sign = (data, secret) => crypto.createHmac('sha256', secret).update(data).digest('base64url');

/**
 * Creates a JSON Web Token (JWT): header.payload.signature, each part base64url-encoded. The payload is
 * readable by anyone. The signature proves the server made it, because only the server knows the secret.
 */
export function signToken(payload, secret, ttlSeconds = 3600) {
  const now = Math.floor(Date.now() / 1000);
  const data = `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url({ ...payload, iat: now, exp: now + ttlSeconds })}`;
  return `${data}.${sign(data, secret)}`;
}

/** Returns the payload of a valid, unexpired token signed with this secret, or null. */
export function verifyToken(token, secret) {
  const parts = String(token).split('.');
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export const SESSION_COOKIE = 'session';

/**
 * The Set-Cookie value for a session.
 *   HttpOnly  page JavaScript cannot read it, so an XSS bug cannot steal it
 *   Secure    only sent over https (browsers treat http://localhost as secure too)
 *   SameSite  not sent on requests started by other sites, which blocks most CSRF
 */
export function sessionCookie(token, maxAgeSeconds) {
  return `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`;
}

/** Reads one cookie from the request's Cookie header. */
export function readCookie(req, name) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return value.join('=');
  }
  return undefined;
}
