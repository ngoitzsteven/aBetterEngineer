import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadConfig } from '../src/config.js';

test('the session secret comes from the environment, and production requires it', () => {
  assert.equal(loadConfig({ SESSION_SECRET: 'from-env' }).sessionSecret, 'from-env');
  assert.throws(() => loadConfig({ NODE_ENV: 'production' }), /SESSION_SECRET/);
});
