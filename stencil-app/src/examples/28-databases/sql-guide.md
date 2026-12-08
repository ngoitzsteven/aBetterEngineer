# Worked example: a small library database

This builds a different schema from the task API (books, authors and genres) to show each idea in
the lesson. You can run every snippet: `sqlite3 library.db`, or in Node:

```js
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys = ON');
```

## 1. Modelling: one-to-many and many-to-many

```sql
CREATE TABLE authors (
  id   INTEGER PRIMARY KEY,
  name TEXT    NOT NULL UNIQUE                     -- no two authors with the same name
);

CREATE TABLE books (
  id        INTEGER PRIMARY KEY,
  title     TEXT    NOT NULL,
  year      INTEGER CHECK (year BETWEEN 1400 AND 2100),
  author_id INTEGER NOT NULL REFERENCES authors (id)   -- one author has many books
);

CREATE TABLE genres (
  id   INTEGER PRIMARY KEY,
  name TEXT    NOT NULL UNIQUE
);

-- A book has many genres and a genre has many books: a join table of pairs.
CREATE TABLE book_genres (
  book_id  INTEGER NOT NULL REFERENCES books (id)  ON DELETE CASCADE,
  genre_id INTEGER NOT NULL REFERENCES genres (id) ON DELETE CASCADE,
  PRIMARY KEY (book_id, genre_id)                  -- each pair at most once
);
```

Why not a `genres TEXT` column holding `"fantasy,classic"`? You could not index it, rename a genre in
one place, count books per genre with SQL, or stop typos like `"fantsy"`. Storing each fact once is
**normalisation**.

## 2. Constraints do the checking for you

```sql
INSERT INTO books (title, author_id) VALUES ('Ghost book', 999);
-- Error: FOREIGN KEY constraint failed
INSERT INTO genres (name) VALUES ('fantasy'), ('fantasy');
-- Error: UNIQUE constraint failed: genres.name
INSERT INTO books (title, year, author_id) VALUES ('Typo', 20024, 1);
-- Error: CHECK constraint failed
```

Validation in the API is still useful (it gives friendly messages), but only the database sees every
write: from the API, from a script someone runs at midnight, from next year's new service.

SQLite trap: foreign keys are only enforced when `PRAGMA foreign_keys = ON` has run on that
connection. Without it, `REFERENCES` is silently ignored. PostgreSQL and MySQL always enforce them.

`ON DELETE CASCADE` means "delete the links too". The alternatives are `RESTRICT` (refuse to delete
an author who still has books) and `SET NULL`. Pick on purpose.

## 3. Reading: JOIN and GROUP BY

```sql
-- Each book with its author's name
SELECT b.title, a.name
  FROM books b
  JOIN authors a ON a.id = b.author_id;

-- How many books per genre, including genres with none (LEFT JOIN keeps them)
SELECT g.name, COUNT(bg.book_id) AS books
  FROM genres g
  LEFT JOIN book_genres bg ON bg.genre_id = g.id
 GROUP BY g.id
 ORDER BY books DESC;
```

## 4. The N+1 problem

```js
// 1 query for the books, then 1 more per book: 101 queries for 100 books.
const books = db.prepare('SELECT * FROM books').all();
for (const book of books) {
  book.genres = db.prepare(
    'SELECT g.name FROM book_genres bg JOIN genres g ON g.id = bg.genre_id WHERE bg.book_id = ?'
  ).all(book.id).map(r => r.name);
}
```

Each query has a fixed cost (a network round trip on a real server), so this gets slower with every
row. Fix: fetch all the genres for all the books at once, then group them in JavaScript.

```js
// 2 queries, however many books.
const books = db.prepare('SELECT * FROM books').all();
const rows = db.prepare(
  `SELECT bg.book_id, g.name
     FROM book_genres bg JOIN genres g ON g.id = bg.genre_id
    WHERE bg.book_id IN (SELECT value FROM json_each(?))`
).all(JSON.stringify(books.map(b => b.id)));

const byBook = new Map(books.map(b => [b.id, []]));
for (const row of rows) byBook.get(row.book_id).push(row.name);
for (const book of books) book.genres = byBook.get(book.id);
```

`json_each(?)` turns one JSON array parameter into rows, so the list of ids is still a placeholder,
never pasted into the SQL. ORMs call this "eager loading" (`include`, `prefetch_related`).

## 5. Transactions: all or nothing

Lending a book takes two writes. If the server crashes between them, the book is gone from the
shelf but nobody has it.

```js
function transaction(db, fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');        // make every change permanent, together
    return result;
  } catch (err) {
    db.exec('ROLLBACK');      // undo every change since BEGIN
    throw err;
  }
}

transaction(db, () => {
  db.prepare('UPDATE copies SET on_shelf = on_shelf - 1 WHERE book_id = ?').run(bookId);
  db.prepare('INSERT INTO loans (book_id, member_id) VALUES (?, ?)').run(bookId, memberId);
});
```

That is the A in **ACID**: atomic. The others: Consistent (constraints hold after every
transaction), Isolated (other connections do not see half-done work), Durable (after COMMIT it
survives a crash).

## 6. Indexes and EXPLAIN

```sql
EXPLAIN QUERY PLAN SELECT * FROM books WHERE author_id = 42 AND year = 1954;
-- SCAN books                      <- reads every row: fine for 100, slow for 10 million

CREATE INDEX books_by_author_year ON books (author_id, year);

EXPLAIN QUERY PLAN SELECT * FROM books WHERE author_id = 42 AND year = 1954;
-- SEARCH books USING INDEX books_by_author_year (author_id=? AND year=?)
```

An index is like the index at the back of a book: sorted keys with a pointer to each row. Rules of
thumb:

- Index the columns you filter, join and sort on. Columns compared with `=` go first.
- An index on `(author_id, year)` also helps `WHERE author_id = ?` alone, but not `WHERE year = ?` alone.
- Every index makes writes a little slower and uses space. Add them for real queries, then check
  the plan, rather than indexing every column.

## 7. Migrations

```
migrations/
  001-create-books.sql
  002-add-genres.sql
  003-index-books-by-author.sql
```

The database records the last version it ran (in SQLite, `PRAGMA user_version`). On start-up the
app runs any newer files, in order, each in a transaction. Never edit a migration that has run
somewhere: other databases already have the old version, and will never run your change. Write a
new file.

## 8. SQL, NoSQL and ORMs

- **SQL databases** shine when data is related and must stay consistent: orders and payments, users
  and permissions, tasks and lists.
- **Document databases** (MongoDB, DynamoDB) store nested JSON and scale writes easily. You give up
  joins and many constraints, so your code has to keep copies in sync.
- **ORMs** (Prisma, Sequelize, SQLAlchemy) map rows to objects and write SQL for you. Query builders
  (Knex, Kysely) help you build SQL safely. Both are useful, but they can hide N+1 queries and slow
  plans, so you still need to read the SQL they generate.
