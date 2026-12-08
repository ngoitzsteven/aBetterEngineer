// Stores tasks in SQLite with Node's built-in node:sqlite module (no packages to install).
// Every query uses ? placeholders: values are sent separately from the SQL, so they can never change it.
import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS tasks (
    id         INTEGER PRIMARY KEY,
    title      TEXT    NOT NULL,
    done       INTEGER NOT NULL DEFAULT 0,
    priority   INTEGER NOT NULL DEFAULT 2,
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
  );
`;

/** SQLite has no boolean type: done is stored as 0 or 1. */
const toTask = row => row && { id: row.id, title: row.title, done: row.done === 1, priority: row.priority };

/** Opens (or creates) the database and returns the operations the API needs. */
export function openStore(file = ':memory:') {
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);

  return {
    list() {
      return db.prepare('SELECT id, title, done, priority FROM tasks ORDER BY id').all().map(toTask);
    },

    get(id) {
      return toTask(db.prepare('SELECT id, title, done, priority FROM tasks WHERE id = ?').get(id));
    },

    create({ title, priority = 2, done = false }) {
      const { lastInsertRowid } = db.prepare('INSERT INTO tasks (title, priority, done) VALUES (?, ?, ?)').run(title, priority, done ? 1 : 0);
      return this.get(Number(lastInsertRowid));
    },

    /** Creates the task with this id, or replaces it. Doing it twice gives the same result (idempotent). */
    put(id, { title, done, priority }) {
      const existed = this.get(id) !== undefined;
      db.prepare(
        `INSERT INTO tasks (id, title, done, priority) VALUES (?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET title = excluded.title, done = excluded.done, priority = excluded.priority`,
      ).run(id, title, done ? 1 : 0, priority);
      return { task: this.get(id), created: !existed };
    },

    /** Changes only the given fields. Returns undefined when there is no such task. */
    update(id, changes) {
      const current = this.get(id);
      if (!current) return undefined;
      const next = { ...current, ...changes };
      db.prepare('UPDATE tasks SET title = ?, done = ?, priority = ? WHERE id = ?').run(next.title, next.done ? 1 : 0, next.priority, id);
      return this.get(id);
    },

    /** Returns true if a task was deleted. */
    remove(id) {
      return db.prepare('DELETE FROM tasks WHERE id = ?').run(id).changes > 0;
    },

    close() {
      db.close();
    },
  };
}
