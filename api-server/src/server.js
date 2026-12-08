// Starts the task API. Configuration comes from environment variables (see config.js and .env.example).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openStore } from './store.js';

const config = loadConfig();
if (config.dbFile !== ':memory:') fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });

const store = openStore(config.dbFile);
const server = http.createServer(createApp({ store, ...config }));
server.listen(config.port, () => {
  console.log(`Task API listening on http://localhost:${server.address().port}`);
});
