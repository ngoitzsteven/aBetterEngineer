# Databases and SQL

## What it is
A relational database stores data in **tables** of rows and columns, and answers questions written in **SQL**. Each row has a **primary key**. Tables point at each other with **foreign keys**, so "task 7 is in list 2" is one number in one column. The database enforces rules you declare (**constraints**), runs several changes as one unit (**transactions**), and uses **indexes** to find rows without reading them all. PostgreSQL, MySQL and SQLite all work this way. The task API uses SQLite, which keeps the whole database in one file.

## Why it matters
Almost every application stores data, and the data usually outlives the code. A missing constraint lets one bug write bad rows that every later feature has to work around. A query that runs once per item is fine in development and takes down production. A multi-step change without a transaction leaves half-finished data after a crash. SQL and data modelling are skills that stay useful for a whole career, whatever language or framework you use.

## A small example
```sql
CREATE TABLE authors (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);
CREATE TABLE books (
  id        INTEGER PRIMARY KEY,
  title     TEXT    NOT NULL,
  author_id INTEGER NOT NULL REFERENCES authors (id)
);
CREATE INDEX books_by_author ON books (author_id);

-- Every author with how many books they wrote, in one query:
SELECT a.name, COUNT(b.id) AS books
  FROM authors a
  LEFT JOIN books b ON b.author_id = a.id
 GROUP BY a.id;
```
The full worked example is in `src/examples/28-databases/sql-guide.md`.

## Key terms
- **Primary key / foreign key**: the column that identifies a row / a column that must match a row in another table.
- **Constraint**: a rule the database enforces, like `NOT NULL`, `UNIQUE`, `CHECK`, `REFERENCES`.
- **Normalisation**: storing each fact once (a tag name in one row), and linking to it instead of copying it.
- **Join table**: a table of pairs (task_id, tag_id) that models a many-to-many relationship.
- **JOIN / GROUP BY**: combine rows from several tables / collapse rows into groups to count or sum them.
- **N+1 query problem**: one query for a list plus one per item, instead of a fixed number.
- **Transaction and ACID**: changes that are Atomic (all or nothing), Consistent, Isolated and Durable.
- **Index and query plan**: a sorted lookup structure / the steps the database chose (`EXPLAIN`).
- **Migration**: a numbered, never-edited script that moves the schema from one version to the next.

## Check your understanding
1. Why put `UNIQUE` on a column when the API already checks for duplicates?
2. A page shows 50 tasks with their tags. How many queries should that take?
3. The server crashes between two `UPDATE`s. What does the data look like with and without a transaction?
4. Why does an index make reads faster but writes slightly slower?
5. When would a document database (like MongoDB) be a better fit than SQL, and what do you give up?

## Further reading
- SQLBolt: interactive SQL lessons https://sqlbolt.com/
- SQLite: query planning https://www.sqlite.org/queryplanner.html
- Use The Index, Luke https://use-the-index-luke.com/
- SQLite foreign key support https://www.sqlite.org/foreignkeys.html
