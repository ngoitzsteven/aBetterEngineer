-- The first version of the schema: one table of tasks.
CREATE TABLE tasks (
  id         INTEGER PRIMARY KEY,
  title      TEXT    NOT NULL,
  done       INTEGER NOT NULL DEFAULT 0,  -- SQLite has no boolean type: 0 or 1
  priority   INTEGER NOT NULL DEFAULT 2,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
