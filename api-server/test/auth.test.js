import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hashPassword, signToken, verifyPassword, verifyToken } from '../src/auth.js';

test('passwords are salted and hashed', async () => {
  const a = await hashPassword('hunter2hunter2');
  const b = await hashPassword('hunter2hunter2');
  assert.notEqual(a, b);
  assert.ok(!a.includes('hunter2'));
  assert.equal(await verifyPassword('hunter2hunter2', a), true);
  assert.equal(await verifyPassword('hunter3hunter3', a), false);
});

test('tokens: signature, algorithm and expiry are all checked', () => {
  const token = signToken({ sub: 7 }, 'secret');
  assert.equal(verifyToken(token, 'secret').sub, 7);
  assert.equal(verifyToken(token, 'other secret'), null);
  const [header, , signature] = token.split('.');
  const forged = Buffer.from(JSON.stringify({ sub: 1, exp: 9999999999 })).toString('base64url');
  assert.equal(verifyToken(`${header}.${forged}.${signature}`, 'secret'), null);
  const none = Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url');
  assert.equal(verifyToken(`${none}.${forged}.`, 'secret'), null);
  assert.equal(verifyToken(signToken({ sub: 7 }, 'secret', -10), 'secret'), null);
});
