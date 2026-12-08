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
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, KEY_LENGTH, SCRYPT);
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('base64url'), hash.toString('base64url')].join('$');
}

/** Checks a password against a stored hash. */
export async function verifyPassword(password, stored) {
  const [scheme, N, r, p, salt, hash] = String(stored).split('$');
  if (scheme !== 'scrypt' || !hash) return false;
  const expected = Buffer.from(hash, 'base64url');
  const actual = await scrypt(password, Buffer.from(salt, 'base64url'), expected.length, { N: Number(N), r: Number(r), p: Number(p) });
  // timingSafeEqual takes the same time however many bytes match, so the timing leaks nothing.
  return crypto.timingSafeEqual(actual, expected);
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
  const [header, payload, signature] = parts;
  let parsedHeader;
  let claims;
  try {
    parsedHeader = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
    claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  // Only accept the algorithm we issue. "alg": "none" tokens have no signature at all.
  if (parsedHeader?.alg !== 'HS256') return null;
  const expected = Buffer.from(sign(`${header}.${payload}`, secret));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  if (typeof claims?.exp !== 'number' || claims.exp <= Date.now() / 1000) return null;
  return claims;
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
