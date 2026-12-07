import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

/** Removes // and /* *\/ comments so checks do not match commented-out code. */
export function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

/** Returns the body of a method or arrow-function field named `name`, or '' if not found. */
export function methodBody(src, name) {
  const re = new RegExp(`\\b${name}\\s*(=\\s*(async\\s*)?\\([^)]*\\)\\s*=>|\\([^)]*\\)[^{]*)\\s*\\{`);
  const m = re.exec(src);
  if (!m) return '';
  let depth = 0;
  const start = m.index + m[0].length - 1;
  for (let i = start; i < src.length; i++) {
    if (src[i] === '{') depth++;
    if (src[i] === '}' && --depth === 0) return src.slice(start + 1, i);
  }
  return '';
}

/** Build the helper object passed to every lesson check. */
export function makeContext(projectDir) {
  const tmp = path.join(os.tmpdir(), 'abe-checks');
  const read = rel => fs.readFile(path.join(projectDir, rel), 'utf8');
  const src = async rel => stripComments(await read(rel));
  const method = async (rel, name) => methodBody(await src(rel), name);

  /** Transpiles a self-contained .ts file and imports it, so checks can call the student's functions. */
  const importTs = async rel => {
    const code = ts.transpileModule(await read(rel), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    await fs.mkdir(tmp, { recursive: true });
    const file = path.join(tmp, `${path.basename(rel, '.ts')}-${Date.now()}-${Math.random().toString(36).slice(2)}.mjs`);
    await fs.writeFile(file, code);
    try {
      return await import(pathToFileURL(file).href);
    } finally {
      await fs.rm(file, { force: true });
    }
  };

  return { projectDir, read, src, method, importTs };
}

/**
 * Runs every check of a lesson. A check returns true to pass, or a string that
 * explains what is still wrong. Thrown errors count as failures.
 */
export async function runChecks(lesson, projectDir) {
  const ctx = makeContext(projectDir);
  const results = [];
  for (const check of lesson.checks) {
    try {
      const out = await check.run(ctx);
      results.push({ name: check.name, pass: out === true, detail: out === true ? '' : String(out) });
    } catch (err) {
      results.push({ name: check.name, pass: false, detail: `Error while checking: ${err.message}` });
    }
  }
  return results;
}
