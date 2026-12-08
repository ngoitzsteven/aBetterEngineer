-- GET /tasks?listId=1&done=false filters on list_id and done. Without an index, SQLite reads every row
-- (SCAN tasks). With this one it jumps straight to the matching rows (SEARCH tasks USING INDEX ...).
-- An index also stores the rowid (id) in order, so ORDER BY id needs no extra sorting.
CREATE INDEX tasks_by_list_and_done ON tasks (list_id, done);
