// Starts the task API. Configuration comes from environment variables:
//   PORT     port to listen on (default 4000; 0 picks a free one)
//   DB_FILE  SQLite file (default data/tasks.db; ":memory:" for a throwaway database)
//   ALLOWED_ORIGIN  the front end allowed to call this API from a browser (default http://localhost:3333)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createApp } from './app.js';
import { openStore } from './store.js';

const port = Number(process.env.PORT ?? 4000);
const dbFile = process.env.DB_FILE ?? 'data/tasks.db';
if (dbFile !== ':memory:') fs.mkdirSync(path.dirname(dbFile), { recursive: true });

const store = openStore(dbFile);
const app = createApp({ store, allowedOrigin: process.env.ALLOWED_ORIGIN ?? 'http://localhost:3333' });

const server = http.createServer(app);
server.listen(port, () => {
  console.log(`Task API listening on http://localhost:${server.address().port}`);
});
