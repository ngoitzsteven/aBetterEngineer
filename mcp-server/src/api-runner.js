import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Starts the student's API (<project>/api) in a child process on a free port with an in-memory database,
 * so a crash or hang in their code can never take down the MCP server. Returns helpers to call it.
 */
export async function startApi(projectDir, env = {}) {
  const cwd = path.join(projectDir, 'api');
  await fs.access(path.join(cwd, 'src', 'server.js')).catch(() => {
    throw new Error(`No API found at ${cwd}. Call start_lesson again to add it to your project.`);
  });
  const child = spawn(process.execPath, ['--no-warnings', 'src/server.js'], {
    cwd,
    env: { ...process.env, PORT: '0', DB_FILE: ':memory:', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  let exited = false;
  child.stdout.on('data', d => (output += d));
  child.stderr.on('data', d => (output += d));
  child.on('exit', () => (exited = true));
  child.on('error', err => {
    exited = true;
    output += `\n${err.message}`;
  });

  const base = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`The API did not start within 5 seconds. Output:\n${output}`)), 5000);
    const onData = () => {
      const m = /listening on (http:\/\/localhost:\d+)/i.exec(output);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    };
    child.stdout.on('data', onData);
    child.on('exit', code => {
      clearTimeout(timer);
      reject(new Error(`The API exited (code ${code}) before it started listening. Output:\n${output.split('\n').slice(-15).join('\n')}`));
    });
  });

  /** One HTTP request. Never hangs: gives up after 3 seconds. */
  async function request(method, urlPath, { body, headers = {}, raw } = {}) {
    try {
      const res = await fetch(base + urlPath, {
        method,
        headers: body !== undefined || raw !== undefined ? { 'Content-Type': 'application/json', ...headers } : headers,
        body: raw !== undefined ? raw : body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(3000),
      });
      const text = await res.text();
      let json;
      try {
        json = text ? JSON.parse(text) : undefined;
      } catch {
        json = undefined;
      }
      return { status: res.status, headers: res.headers, text, json };
    } catch (err) {
      // A crash closes the socket before the exit event arrives: give it a moment.
      if (!exited) await new Promise(resolve => setTimeout(resolve, 200));
      const reason = exited ? 'the API process crashed' : err.name === 'TimeoutError' ? 'no response within 3 seconds' : err.message;
      return { status: 0, error: reason, headers: new Headers(), text: '', json: undefined };
    }
  }

  return {
    base,
    request,
    get alive() {
      return !exited;
    },
    output: () => output,
    stop: () => child.kill(),
  };
}

/** Runs fn with a fresh API, and always stops it afterwards. */
export async function withApi(projectDir, fn, env) {
  let api;
  try {
    api = await startApi(projectDir, env);
  } catch (err) {
    return err.message;
  }
  try {
    return await fn(api);
  } finally {
    api.stop();
  }
}

/**
 * Imports the student's API modules in this process, from a fresh temporary copy of api/src and
 * api/migrations, so an edited file is never served from the module cache. Runs fn with an import
 * function, then deletes the copy. Use it to test the store or the schema without HTTP.
 */
export async function withApiModules(projectDir, fn) {
  const api = path.join(projectDir, 'api');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'abe-api-'));
  try {
    for (const dir of ['src', 'migrations']) {
      await fs.cp(path.join(api, dir), path.join(tmp, dir), { recursive: true }).catch(() => {});
    }
    await fs.writeFile(path.join(tmp, 'package.json'), '{ "type": "module" }');
    const load = file => import(pathToFileURL(path.join(tmp, file)).href);
    return await fn(load);
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
}
