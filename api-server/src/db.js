// Opens the SQLite database and brings its schema up to date with the files in migrations/.
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const MIGRATIONS_DIR = new URL('../migrations/', import.meta.url);

/** Opens (or creates) the database, applies any new migrations, and turns on foreign key checks. */
export function openDb(file = ':memory:') {
  const db = new DatabaseSync(file);
  migrate(db);
  // SQLite ignores REFERENCES clauses unless this is on, and it is off by default for every connection.
  db.exec('PRAGMA foreign_keys = ON');
  return db;
}

/**
 * Applies each migration file that is newer than the database, in order, and records the version in
 * PRAGMA user_version. A migration that has run is never edited: a change to the schema is a new file.
 */
export function migrate(db, dir = MIGRATIONS_DIR) {
  const files = fs.readdirSync(dir).filter(name => /^\d+-.*\.sql$/.test(name)).sort();
  let { user_version: version } = db.prepare('PRAGMA user_version').get();
  for (const name of files) {
    const number = Number.parseInt(name, 10);
    if (number <= version) continue;
    const sql = fs.readFileSync(new URL(name, dir), 'utf8');
    // All or nothing: a migration that fails halfway leaves the schema as it was.
    transaction(db, () => {
      db.exec(sql);
      db.exec(`PRAGMA user_version = ${number}`);
    });
    version = number;
  }
}

/**
 * Runs fn inside a transaction: every change it makes is saved together (COMMIT), or, if it throws,
 * none of them are (ROLLBACK). Returns what fn returns.
 */
export function transaction(db, fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
