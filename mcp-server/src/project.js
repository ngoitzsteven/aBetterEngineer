import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

/** The pristine Stencil app that every student project is copied from. */
export const TEMPLATE_DIR = process.env.ABE_TEMPLATE_DIR
  ? path.resolve(process.env.ABE_TEMPLATE_DIR)
  : path.resolve(here, '../../stencil-app');

export const LESSONS_DIR = path.resolve(here, '../lessons');

/** The task API used by the back-end lessons. It is copied into <project>/api. */
export const API_TEMPLATE_DIR = process.env.ABE_API_TEMPLATE_DIR
  ? path.resolve(process.env.ABE_API_TEMPLATE_DIR)
  : path.resolve(here, '../../api-server');

const API_PREFIX = 'api/';

const SKIP = new Set(['node_modules', 'www', 'dist', '.stencil', 'data']);

/** Where a project-relative file lives in the templates: api/... in the API, everything else in the Stencil app. */
export function templatePath(rel) {
  return rel.startsWith(API_PREFIX) ? path.join(API_TEMPLATE_DIR, rel.slice(API_PREFIX.length)) : path.join(TEMPLATE_DIR, rel);
}

/** Adds the API to a project created before the back-end lessons existed. */
export async function ensureApi(projectDir) {
  if (await exists(path.join(projectDir, 'api', 'package.json'))) return;
  await copyApi(projectDir);
}

async function copyApi(projectDir) {
  await fs.cp(API_TEMPLATE_DIR, path.join(projectDir, 'api'), {
    recursive: true,
    filter: src => !SKIP.has(path.basename(src)),
  });
}

/** Default student project: <repo>/workspace, ignored by git so lessons never touch the template. */
export const DEFAULT_PROJECT_DIR = path.resolve(here, '../../workspace');

export function resolveProjectDir(projectDir) {
  return path.resolve(projectDir || process.env.ABE_PROJECT_DIR || DEFAULT_PROJECT_DIR);
}

export async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

/** Copies the template into projectDir, skipping build output and dependencies. */
export async function createProject(projectDir, { overwrite = false } = {}) {
  if ((await exists(projectDir)) && (await fs.readdir(projectDir)).length > 0 && !overwrite) {
    throw new Error(`${projectDir} already exists and is not empty. Pass overwrite: true or use reset_project.`);
  }
  await fs.mkdir(projectDir, { recursive: true });
  await fs.cp(TEMPLATE_DIR, projectDir, {
    recursive: true,
    filter: src => !SKIP.has(path.basename(src)),
  });
  await copyApi(projectDir);
  await writeProgress(projectDir, { currentLesson: null, completed: [] });
}

/** Restores files from the templates. With no list, restores the whole src folder and the API's src folder. */
export async function restoreFiles(projectDir, files) {
  if (!files) {
    await fs.rm(path.join(projectDir, 'src'), { recursive: true, force: true });
    await fs.cp(path.join(TEMPLATE_DIR, 'src'), path.join(projectDir, 'src'), { recursive: true });
    await ensureApi(projectDir);
    await fs.rm(path.join(projectDir, 'api', 'src'), { recursive: true, force: true });
    await fs.cp(path.join(API_TEMPLATE_DIR, 'src'), path.join(projectDir, 'api', 'src'), { recursive: true });
    return;
  }
  for (const rel of files) {
    if (rel.startsWith(API_PREFIX)) await ensureApi(projectDir);
    const dest = path.join(projectDir, rel);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.copyFile(templatePath(rel), dest);
  }
}

export async function assertProject(projectDir) {
  if (!(await exists(path.join(projectDir, 'stencil.config.ts')))) {
    throw new Error(`No Stencil project found at ${projectDir}. Run create_project first.`);
  }
}

const progressFile = dir => path.join(dir, '.abe', 'progress.json');

export async function readProgress(projectDir) {
  try {
    return JSON.parse(await fs.readFile(progressFile(projectDir), 'utf8'));
  } catch {
    return { currentLesson: null, completed: [] };
  }
}

export async function writeProgress(projectDir, progress) {
  await fs.mkdir(path.dirname(progressFile(projectDir)), { recursive: true });
  await fs.writeFile(progressFile(projectDir), JSON.stringify(progress, null, 2));
}
