import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ensureApi, LESSONS_DIR } from './project.js';

async function walk(dir, base = dir) {
  const out = [];
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []); // a lesson may have no broken/ folder
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full, base)));
    else out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
}

let cache;

/**
 * Each lesson lives in lessons/<NN-id>/ with:
 *   intro.md   topic introduction, shown by learn_topic before any code changes
 *   lesson.js  metadata, hints and checks
 *   broken/    files (same paths as in the project) that replace the working versions (optional)
 *
 * Tooling lessons (git, command line) can instead export:
 *   setup(projectDir)  builds a practice folder (for example labs/git) after the broken files are copied
 *   solve(projectDir)  does the exercise, so tests can prove the checks pass once it is done
 *   sandbox            the practice folder, relative to the project
 *   solution           text shown by show_solution, for lessons with no broken files
 */
export async function loadLessons() {
  if (cache) return cache;
  const dirs = (await fs.readdir(LESSONS_DIR, { withFileTypes: true }))
    .filter(d => d.isDirectory())
    .map(d => d.name)
    .sort();
  cache = [];
  for (const name of dirs) {
    const dir = path.join(LESSONS_DIR, name);
    const { default: lesson } = await import(pathToFileURL(path.join(dir, 'lesson.js')).href);
    const brokenDir = path.join(dir, 'broken');
    const files = await walk(brokenDir);
    const intro = await fs.readFile(path.join(dir, 'intro.md'), 'utf8');
    cache.push({ ...lesson, number: cache.length + 1, dir, brokenDir, files, intro });
  }
  return cache;
}

export async function getLesson(id) {
  const lessons = await loadLessons();
  const lesson = lessons.find(l => l.id === id || String(l.number) === String(id));
  if (!lesson) throw new Error(`Unknown lesson "${id}". Use list_lessons to see the ids.`);
  return lesson;
}

/** Copies the lesson's broken files over the project. */
export async function applyLesson(lesson, projectDir) {
  // Projects made before the back-end lessons have no api/ folder yet: add it before breaking it.
  if (lesson.files.some(rel => rel.startsWith('api/'))) await ensureApi(projectDir);
  for (const rel of lesson.files) {
    const dest = path.join(projectDir, rel);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.copyFile(path.join(lesson.brokenDir, rel), dest);
  }
  if (lesson.setup) await lesson.setup(projectDir);
}
