-- Tasks belong to a list, and can have any number of tags.

-- One-to-many: a list has many tasks, a task is in one list.
CREATE TABLE lists (
  id   INTEGER PRIMARY KEY,
  name TEXT    NOT NULL UNIQUE
);
INSERT INTO lists (id, name) VALUES (1, 'Inbox');

-- Existing tasks go to the Inbox. A foreign key: list_id must be the id of a real list.
ALTER TABLE tasks ADD COLUMN list_id INTEGER NOT NULL DEFAULT 1 REFERENCES lists (id);

-- Many-to-many: a tag is used by many tasks, a task has many tags.
-- Each tag name is stored once; task_tags links the two (a "join table").
CREATE TABLE tags (
  id   INTEGER PRIMARY KEY,
  name TEXT    NOT NULL
);

CREATE TABLE task_tags (
  task_id INTEGER NOT NULL,
  tag_id  INTEGER NOT NULL
);
