// All the SQL lives here. The rest of the API calls these functions and never sees a query.
// Every query uses ? placeholders: values are sent separately from the SQL, so they can never change it.
import { openDb, transaction } from './db.js';

/** A failure the API should report to the client: kind is 'not_found', 'conflict', 'invalid' or 'forbidden'. */
export class StoreError extends Error {
  constructor(kind, message) {
    super(message);
    this.name = 'StoreError';
    this.kind = kind;
  }
}

/**
 * Turns a row into the task the API returns. The column is still called done: renaming a column in a
 * live database is its own migration, so the API name (completed) changed first.
 */
const toTask = (row, tags = []) => ({
  id: row.id,
  title: row.title,
  completed: row.done === 1,
  priority: row.priority,
  listId: row.list_id,
  tags,
});

const TASK_COLUMNS = 'id, title, done, priority, list_id';

/** The guest user (see migrations/004-users.sql): who owns tasks made without logging in. */
export const GUEST_ID = 1;

/**
 * Most functions take an ownerId: they then only see that user's tasks. Another user's task behaves
 * exactly like a task that does not exist. Leave it out (undefined) to see every task.
 */
const ownerClause = (ownerId, column = 'owner_id') => (ownerId === undefined ? ['1 = 1', []] : [`${column} = ?`, [ownerId]]);

/** Opens (or creates) the database and returns the operations the API needs. */
export function openStore(file = ':memory:') {
  const db = openDb(file);

  /** Tag names for many tasks in ONE query, as a Map from task id to names. */
  function tagsFor(taskIds) {
    const byTask = new Map(taskIds.map(id => [id, []]));
    if (taskIds.length === 0) return byTask;
    const rows = db
      .prepare(
        `SELECT tt.task_id, tg.name
           FROM task_tags tt
           JOIN tags tg ON tg.id = tt.tag_id
          WHERE tt.task_id IN (SELECT value FROM json_each(?))
          ORDER BY tg.name`,
      )
      .all(JSON.stringify(taskIds));
    for (const row of rows) byTask.get(row.task_id).push(row.name);
    return byTask;
  }

  /** Replaces a task's tags. Creates tag names that do not exist yet. */
  function setTags(taskId, names) {
    db.prepare('DELETE FROM task_tags WHERE task_id = ?').run(taskId);
    for (const name of new Set(names)) {
      const tag = db.prepare('SELECT id FROM tags WHERE name = ?').get(name);
      const tagId = tag ? tag.id : Number(db.prepare('INSERT INTO tags (name) VALUES (?)').run(name).lastInsertRowid);
      db.prepare('INSERT INTO task_tags (task_id, tag_id) VALUES (?, ?)').run(taskId, tagId);
    }
  }

  function assertListExists(listId) {
    if (!db.prepare('SELECT 1 FROM lists WHERE id = ?').get(listId)) throw new StoreError('invalid', `List ${listId} does not exist`);
  }

  const store = {
    /**
     * Tasks in id order, optionally filtered. afterId and limit page through them:
     * list({ afterId: 20, limit: 10 }) is the 10 tasks after id 20.
     */
    list({ ownerId, listId, completed, tag, q, afterId, limit = -1 } = {}) {
      const where = [];
      const params = [];
      if (ownerId !== undefined) {
        where.push('owner_id = ?');
        params.push(ownerId);
      }
      if (listId !== undefined) {
        where.push('list_id = ?');
        params.push(listId);
      }
      if (completed !== undefined) {
        where.push('done = ?');
        params.push(completed ? 1 : 0);
      }
      if (tag !== undefined) {
        where.push('id IN (SELECT tt.task_id FROM task_tags tt JOIN tags tg ON tg.id = tt.tag_id WHERE tg.name = ?)');
        params.push(tag);
      }
      if (q !== undefined) {
        // Search: the text is a parameter, never part of the SQL. % and _ are LIKE wildcards, so they
        // are escaped to match themselves ("50%" finds "50%", not "500").
        where.push("title LIKE ? ESCAPE '\\'");
        params.push(`%${q.replace(/[\\%_]/g, char => `\\${char}`)}%`);
      }
      if (afterId !== undefined) {
        where.push('id > ?');
        params.push(afterId);
      }
      const rows = db
        .prepare(`SELECT ${TASK_COLUMNS} FROM tasks ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY id LIMIT ?`)
        .all(...params, limit);
      // Two queries in total, however many tasks: not one more query per task (the "N+1" problem).
      const tags = tagsFor(rows.map(row => row.id));
      return rows.map(row => toTask(row, tags.get(row.id)));
    },

    get(id, ownerId) {
      const [owned, ownerParams] = ownerClause(ownerId);
      const row = db.prepare(`SELECT ${TASK_COLUMNS} FROM tasks WHERE id = ? AND ${owned}`).get(id, ...ownerParams);
      return row && toTask(row, tagsFor([id]).get(id));
    },

    create({ title, priority = 2, completed = false, listId = 1, tags = [] }, ownerId = GUEST_ID) {
      return transaction(db, () => {
        assertListExists(listId);
        const { lastInsertRowid } = db
          .prepare('INSERT INTO tasks (title, priority, done, list_id, owner_id) VALUES (?, ?, ?, ?, ?)')
          .run(title, priority, completed ? 1 : 0, listId, ownerId);
        const id = Number(lastInsertRowid);
        setTags(id, tags);
        return store.get(id);
      });
    },

    /** Creates the task with this id, or replaces it. Doing it twice gives the same result (idempotent). */
    put(id, { title, completed, priority, listId = 1, tags = [] }, ownerId = GUEST_ID) {
      return transaction(db, () => {
        assertListExists(listId);
        const existing = db.prepare('SELECT owner_id FROM tasks WHERE id = ?').get(id);
        if (existing && existing.owner_id !== ownerId) throw new StoreError('forbidden', `Task ${id} belongs to another user`);
        const existed = existing !== undefined;
        db.prepare(
          `INSERT INTO tasks (id, title, done, priority, list_id, owner_id) VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT (id) DO UPDATE SET title = excluded.title, done = excluded.done,
                                          priority = excluded.priority, list_id = excluded.list_id`,
        ).run(id, title, completed ? 1 : 0, priority, listId, ownerId);
        setTags(id, tags);
        return { task: store.get(id), created: !existed };
      });
    },

    /** Changes only the given fields. Returns undefined when there is no such task. */
    update(id, changes, ownerId) {
      return transaction(db, () => {
        const current = store.get(id, ownerId);
        if (!current) return undefined;
        const next = { ...current, ...changes };
        if (changes.listId !== undefined) assertListExists(next.listId);
        db.prepare('UPDATE tasks SET title = ?, done = ?, priority = ?, list_id = ? WHERE id = ?').run(
          next.title,
          next.completed ? 1 : 0,
          next.priority,
          next.listId,
          id,
        );
        if (changes.tags !== undefined) setTags(id, changes.tags);
        return store.get(id);
      });
    },

    /** Returns true if a task was deleted. Its task_tags rows go with it (ON DELETE CASCADE). */
    remove(id, ownerId) {
      const [owned, ownerParams] = ownerClause(ownerId);
      return db.prepare(`DELETE FROM tasks WHERE id = ? AND ${owned}`).run(id, ...ownerParams).changes > 0;
    },

    /** Every list with how many tasks it has, and how many are open: one query with a GROUP BY. */
    lists(ownerId) {
      const [owned, ownerParams] = ownerClause(ownerId, 't.owner_id');
      return db
        .prepare(
          `SELECT l.id, l.name, COUNT(t.id) AS taskCount, COALESCE(SUM(t.done = 0), 0) AS openCount
             FROM lists l
             LEFT JOIN tasks t ON t.list_id = l.id AND ${owned}
            GROUP BY l.id
            ORDER BY l.id`,
        )
        .all(...ownerParams)
        .map(row => ({ ...row }));
    },

    createList(name) {
      try {
        const { lastInsertRowid } = db.prepare('INSERT INTO lists (name) VALUES (?)').run(name);
        return { id: Number(lastInsertRowid), name, taskCount: 0, openCount: 0 };
      } catch (err) {
        // 2067 is SQLITE_CONSTRAINT_UNIQUE: the database itself guarantees names are unique.
        if (err.errcode === 2067) throw new StoreError('conflict', `A list called "${name}" already exists`);
        throw err;
      }
    },

    /**
     * Moves tasks to another list: all of them, or (if any is missing) none of them.
     * Returns how many moved.
     */
    moveTasks(taskIds, listId, ownerId) {
      const [owned, ownerParams] = ownerClause(ownerId);
      return transaction(db, () => {
        if (!db.prepare('SELECT 1 FROM lists WHERE id = ?').get(listId)) throw new StoreError('not_found', `List ${listId} not found`);
        for (const id of taskIds) {
          const { changes } = db.prepare(`UPDATE tasks SET list_id = ? WHERE id = ? AND ${owned}`).run(listId, id, ...ownerParams);
          if (changes === 0) throw new StoreError('invalid', `Task ${id} does not exist`);
        }
        return taskIds.length;
      });
    },

    /** Creates an account. Emails are unique, ignoring case. */
    createUser(email, passwordHash) {
      try {
        const { lastInsertRowid } = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)').run(email, passwordHash);
        return { id: Number(lastInsertRowid), email };
      } catch (err) {
        if (err.errcode === 2067) throw new StoreError('conflict', 'An account with that email already exists');
        throw err;
      }
    },

    /** The account with this email, including its password hash (for logging in only). */
    findUserByEmail(email) {
      const row = db.prepare('SELECT id, email, password_hash FROM users WHERE email = ?').get(email);
      return row && { id: row.id, email: row.email, passwordHash: row.password_hash };
    },

    getUser(id) {
      const row = db.prepare('SELECT id, email FROM users WHERE id = ?').get(id);
      return row && { ...row };
    },

    close() {
      db.close();
    },
  };
  return store;
}
