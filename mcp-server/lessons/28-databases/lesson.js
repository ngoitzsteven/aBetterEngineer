import fs from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync, StatementSync } from 'node:sqlite';
import { withApiModules } from '../../src/api-runner.js';

const INDEX_MIGRATION = 'api/migrations/003-index-tasks-by-list.sql';

/**
 * Records every SQL statement run while fn runs: [{ sql, args }]. Also remembers the last database
 * used, so a check can EXPLAIN a query the student's code ran.
 */
async function recordQueries(fn) {
  const runs = [];
  let lastDb;
  const originals = {};
  for (const name of ['all', 'get', 'run', 'iterate']) {
    originals[name] = StatementSync.prototype[name];
    StatementSync.prototype[name] = function (...args) {
      runs.push({ sql: this.sourceSQL, args });
      return originals[name].apply(this, args);
    };
  }
  const prepare = DatabaseSync.prototype.prepare;
  DatabaseSync.prototype.prepare = function (sql) {
    lastDb = this;
    return prepare.call(this, sql);
  };
  try {
    const result = await fn();
    return { runs, result, db: lastDb };
  } finally {
    Object.assign(StatementSync.prototype, originals);
    DatabaseSync.prototype.prepare = prepare;
  }
}

/** Runs fn with a fresh in-memory store and database built from the student's code and migrations. */
const withStudentDb = (projectDir, fn) =>
  withApiModules(projectDir, async load => {
    const { openStore, StoreError } = await load('src/store.js');
    const { openDb } = await load('src/db.js');
    const store = openStore(':memory:');
    try {
      return await fn({ store, StoreError, openDb });
    } finally {
      store.close();
    }
  });

/** True if running fn throws. */
const throws = fn => {
  try {
    fn();
    return false;
  } catch {
    return true;
  }
};

export default {
  id: 'databases',
  title: 'Databases and SQL',
  summary: 'Make the schema protect the data with keys and constraints, fix an N+1 query, wrap a multi-step change in a transaction, and add an index you can prove with EXPLAIN.',
  example: 'src/examples/28-databases/sql-guide.md',
  concept: `
The task API stores its data in SQLite (api/data/tasks.db), a real relational database in one file.

  - Tables, rows and columns. A primary key identifies a row. A foreign key (REFERENCES) points at a row
    in another table, and the database refuses links to rows that do not exist.
  - Relationships: one-to-many (a list has many tasks: tasks.list_id) and many-to-many (tasks and tags,
    linked through a join table, task_tags).
  - Constraints (NOT NULL, UNIQUE, PRIMARY KEY, FOREIGN KEY) are rules the database enforces for every
    piece of code, including code written next year. Checks in JavaScript only protect one code path.
  - Migrations: numbered files that change the schema step by step (api/migrations). The database records
    which ones it has run.
  - N+1 queries: one query for a list, then one more per item. Fast with 3 rows, slow with 3,000.
  - Transactions: BEGIN ... COMMIT makes several changes happen together or not at all (ROLLBACK).
  - Indexes: a sorted copy of some columns that lets the database find rows without reading them all.
    EXPLAIN QUERY PLAN shows whether a query SCANs the whole table or SEARCHes an index.
`,
  task: `
Work in api/ (npm test runs its tests; the lesson's checks build a fresh in-memory database from your code).

1. Schema: api/migrations/002-lists-and-tags.sql creates tags and task_tags with no rules. The same tag
   can be stored twice, a task can get the same tag twice, links can point at tasks that do not exist,
   and deleting a task leaves its links behind. Add UNIQUE, a composite PRIMARY KEY, and foreign keys with
   ON DELETE CASCADE. (This migration has not shipped yet, so editing it is fine. Once a migration has
   run anywhere, you add a new one instead.)
2. Foreign keys are still not enforced: SQLite only checks them when PRAGMA foreign_keys = ON, per
   connection. Turn it on in api/src/db.js, after the migrations run.
3. N+1: store.list() in api/src/store.js runs one extra query per task to load its tags. Load the tags for
   all the tasks with one query (tagsFor already accepts many ids).
4. Transaction: store.moveTasks([1, 999, 2], listId) moves task 1, then fails on 999, and leaves the move
   half done. Make it all or nothing (db.js has a transaction helper).
5. Index: GET /tasks?listId=1&completed=false reads every row of tasks. Add a new migration,
   api/migrations/003-index-tasks-by-list.sql, that creates an index so the query plan shows SEARCH ... USING INDEX.
`,
  hints: [
    'Open src/examples/28-databases/sql-guide.md: it shows constraints, a join table, an N+1 fix, a transaction and EXPLAIN QUERY PLAN with a different schema. To see your own query plan, run sqlite3 data/tasks.db (or node) and type EXPLAIN QUERY PLAN SELECT ...',
    '1: name TEXT NOT NULL UNIQUE; in task_tags: task_id INTEGER NOT NULL REFERENCES tasks (id) ON DELETE CASCADE, the same for tag_id, and PRIMARY KEY (task_id, tag_id). 3: call tagsFor(rows.map(row => row.id)) once, before the map. 4: return transaction(db, () => { ...the existing body... }).',
    '2: db.exec(\'PRAGMA foreign_keys = ON\'); after migrate(db). 5: CREATE INDEX tasks_by_list_and_done ON tasks (list_id, done); Both columns are compared with =, so both belong in the index, in that order.',
  ],
  setup: async projectDir => {
    // The index is part of the exercise: remove it so the student writes the migration.
    await fs.rm(path.join(projectDir, INDEX_MIGRATION), { force: true });
  },
  solution: `
api/migrations/003-index-tasks-by-list.sql (a new file):

CREATE INDEX tasks_by_list_and_done ON tasks (list_id, done);
`,
  checks: [
    {
      name: 'The schema stops duplicates',
      run: ({ projectDir }) =>
        withStudentDb(projectDir, ({ openDb }) => {
          const db = openDb(':memory:');
          db.exec("INSERT INTO tasks (id, title) VALUES (1, 'A')");
          db.exec("INSERT INTO tags (id, name) VALUES (1, 'work')");
          if (!throws(() => db.exec("INSERT INTO tags (name) VALUES ('work')"))) return 'Two tags can both be called "work". Make tags.name UNIQUE.';
          db.exec('INSERT INTO task_tags (task_id, tag_id) VALUES (1, 1)');
          if (!throws(() => db.exec('INSERT INTO task_tags (task_id, tag_id) VALUES (1, 1)')))
            return 'A task can be linked to the same tag twice. Give task_tags a PRIMARY KEY (task_id, tag_id).';
          db.close();
          return true;
        }),
    },
    {
      name: 'Foreign keys are enforced and cascade',
      run: ({ projectDir }) =>
        withStudentDb(projectDir, ({ openDb }) => {
          const db = openDb(':memory:');
          const fk = db.prepare('PRAGMA foreign_key_list(task_tags)').all();
          const refs = new Set(fk.map(row => row.table));
          if (!refs.has('tasks') || !refs.has('tags')) return 'task_tags.task_id and task_tags.tag_id should REFERENCE tasks (id) and tags (id).';
          if (!fk.every(row => row.on_delete === 'CASCADE')) return 'Add ON DELETE CASCADE to both foreign keys, so deleting a task or tag removes its links.';
          if (db.prepare('PRAGMA foreign_keys').get().foreign_keys !== 1)
            return 'The foreign keys are declared but SQLite ignores them: openDb must run PRAGMA foreign_keys = ON.';
          if (!throws(() => db.exec('INSERT INTO task_tags (task_id, tag_id) VALUES (999, 999)'))) return 'A link to a task that does not exist was saved.';
          db.exec("INSERT INTO tasks (id, title) VALUES (1, 'A'); INSERT INTO tags (id, name) VALUES (1, 'work'); INSERT INTO task_tags VALUES (1, 1)");
          db.exec('DELETE FROM tasks WHERE id = 1');
          const left = db.prepare('SELECT COUNT(*) AS n FROM task_tags').get().n;
          db.close();
          return left === 0 || 'Deleting a task left its task_tags rows behind.';
        }),
    },
    {
      name: 'Listing tasks takes a fixed number of queries',
      run: ({ projectDir }) =>
        withStudentDb(projectDir, async ({ store }) => {
          for (let i = 1; i <= 20; i++) store.create({ title: `Task ${i}`, tags: i % 2 ? ['odd'] : ['even', 'x'] });
          const { runs, result } = await recordQueries(() => store.list());
          if (result.length !== 20) return `store.list() should return all 20 tasks, got ${result.length}.`;
          if (result[0].tags.join() !== 'odd' || result[1].tags.join() !== 'even,x') return `Tags are wrong: task 1 has ${JSON.stringify(result[0].tags)}, task 2 has ${JSON.stringify(result[1].tags)}.`;
          return runs.length <= 3 || `store.list() ran ${runs.length} queries for 20 tasks: one per task (N+1). Load all the tags with one query.`;
        }),
    },
    {
      name: 'Moving tasks is all or nothing',
      run: ({ projectDir }) =>
        withStudentDb(projectDir, ({ store }) => {
          const work = store.createList('Work');
          const a = store.create({ title: 'A' });
          const b = store.create({ title: 'B' });
          if (!throws(() => store.moveTasks([a.id, 999, b.id], work.id))) return 'moveTasks should throw when a task does not exist.';
          if (store.get(a.id).listId !== 1) return 'moveTasks failed on task 999 but task A had already moved. Wrap the moves in a transaction.';
          if (throws(() => store.moveTasks([a.id, b.id], work.id))) return 'moveTasks([A, B]) should work after a failed move. Did the transaction ROLLBACK?';
          return (store.get(a.id).listId === work.id && store.get(b.id).listId === work.id) || 'moveTasks([A, B]) should move both tasks.';
        }),
    },
    {
      name: 'Filtering by list and status uses an index',
      run: ({ projectDir }) =>
        withStudentDb(projectDir, async ({ store }) => {
          const { runs, db } = await recordQueries(() => store.list({ listId: 1, completed: false }));
          const query = runs.find(r => /\bfrom\s+tasks\b/i.test(r.sql) && /list_id\s*=\s*\?/i.test(r.sql));
          if (!query) return 'Could not find the tasks query in store.list({ listId, completed }).';
          const plan = db
            .prepare(`EXPLAIN QUERY PLAN ${query.sql}`)
            .all(...query.args)
            .map(row => row.detail)
            .join('; ');
          if (/SCAN tasks/i.test(plan) && !/USING (COVERING )?INDEX/i.test(plan)) return `The plan is "${plan}": SQLite reads every row. Add an index in a new migration (003-...sql).`;
          return /USING (COVERING )?INDEX \S+ \(list_id=\? AND done=\?/i.test(plan) || `The plan is "${plan}". Index both columns the query compares: (list_id, done).`;
        }),
    },
  ],
  takeaway: `
Put rules in the database, not just in code: constraints protect the data from every bug in every
program that ever touches it. Count your queries, wrap multi-step changes in transactions, and check
EXPLAIN before you guess why something is slow. These habits matter at 1,000 rows and decide whether you
survive 10 million.
`,
};
