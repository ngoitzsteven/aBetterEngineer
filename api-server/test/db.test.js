// Tests the schema directly: migrations, constraints and indexes.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { migrate, openDb } from '../src/db.js';

test('migrations run in order, once, and record the version', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const { user_version } = db.prepare('PRAGMA user_version').get();
  assert.ok(user_version >= 3);
  migrate(db); // running again changes nothing
  assert.equal(db.prepare('PRAGMA user_version').get().user_version, user_version);
});

test('foreign keys are enforced and deleting a task removes its tag links', () => {
  const db = openDb(':memory:');
  assert.throws(() => db.prepare('INSERT INTO tasks (title, list_id) VALUES (?, ?)').run('x', 99), /FOREIGN KEY/);
  db.prepare('INSERT INTO tasks (id, title) VALUES (1, ?)').run('x');
  db.prepare("INSERT INTO tags (id, name) VALUES (1, 'a')").run();
  db.prepare('INSERT INTO task_tags VALUES (1, 1)').run();
  assert.throws(() => db.prepare('INSERT INTO task_tags VALUES (1, 1)').run(), /UNIQUE|PRIMARY KEY/);
  db.prepare('DELETE FROM tasks WHERE id = 1').run();
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM task_tags').get().n, 0);
});

test('filtering by list and status uses an index', () => {
  const db = openDb(':memory:');
  const plan = db
    .prepare('EXPLAIN QUERY PLAN SELECT id FROM tasks WHERE list_id = ? AND done = ? ORDER BY id')
    .all(1, 0)
    .map(row => row.detail)
    .join('\n');
  assert.match(plan, /USING (COVERING )?INDEX/);
});
