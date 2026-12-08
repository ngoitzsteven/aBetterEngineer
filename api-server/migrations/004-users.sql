-- Accounts, and an owner for every task.
CREATE TABLE users (
  id            INTEGER PRIMARY KEY,
  email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,  -- Ann@x.com and ann@x.com are the same account
  password_hash TEXT    NOT NULL,                        -- never the password itself
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- The guest: who you are until you log in, so the API still works without an account.
-- Its hash is not a valid hash, so nobody can log in as the guest.
INSERT INTO users (id, email, password_hash) VALUES (1, 'guest@localhost', '!');

-- Existing tasks belong to the guest.
ALTER TABLE tasks ADD COLUMN owner_id INTEGER NOT NULL DEFAULT 1 REFERENCES users (id) ON DELETE CASCADE;
