// Verifies every lesson: the working template passes all checks, and the broken
// version fails at least one. Set ABE_TEST_BUILD=1 to also compile each broken state.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { runBuild } from '../src/build.js';
import { runChecks } from '../src/checks.js';
import { applyLesson, loadLessons } from '../src/lessons.js';
import { buildBrokenFiles } from '../scripts/make-broken.js';
import { TEMPLATE_DIR, createProject, exists, restoreFiles, templatePath } from '../src/project.js';

const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'abe-test-'));
await createProject(dir, { overwrite: true });
const withBuild = process.env.ABE_TEST_BUILD === '1' && (await exists(path.join(TEMPLATE_DIR, 'node_modules')));
if (withBuild) await fs.symlink(path.join(TEMPLATE_DIR, 'node_modules'), path.join(dir, 'node_modules'), 'dir');

const lessons = await loadLessons();

test('every lesson has an intro and its files exist in the template', async () => {
  for (const lesson of lessons) {
    assert.ok(lesson.intro.length > 500, `${lesson.id}: intro.md is missing or too short`);
    for (const rel of lesson.example.split(' and ')) assert.ok(await exists(templatePath(rel)), `${lesson.id}: example ${rel} missing`);
    for (const rel of lesson.files) assert.ok(await exists(templatePath(rel)), `${lesson.id}: ${rel} missing from template`);
  }
});

for (const lesson of lessons) {
  test(`${lesson.number}. ${lesson.id}: template passes, broken fails`, async () => {
    await restoreFiles(dir);
    // Lessons that run project tools (like vitest) can only pass when node_modules is linked in.
    if (!lesson.solve && (!lesson.needsInstall || withBuild)) {
      const good = await runChecks(lesson, dir);
      for (const r of good) assert.ok(r.pass, `template should pass "${r.name}": ${r.detail}`);
    }

    await applyLesson(lesson, dir);
    const bad = await runChecks(lesson, dir);
    const failing = bad.filter(r => !r.pass).length;
    assert.ok(failing > 0, 'broken version should fail at least one check');
    console.log(`  ${lesson.id}: ${failing}/${bad.length} checks fail when broken`);

    if (lesson.solve) {
      await lesson.solve(dir);
      const solved = await runChecks(lesson, dir);
      for (const r of solved) assert.ok(r.pass, `solved lab should pass "${r.name}": ${r.detail}`);
    }

    if (withBuild) {
      const b = await runBuild(dir);
      assert.ok(b.ok, `broken version should still compile:\n${b.output}`);
    }
  });
}

test('broken API files match api-server/ plus each lesson\'s breaks.txt', async () => {
  for (const { lesson, rel, file, text } of await buildBrokenFiles()) {
    assert.equal(await fs.readFile(file, 'utf8'), text, `${lesson}/broken/${rel} is out of date: run node scripts/make-broken.js`);
  }
});

test('cleanup', async () => {
  await fs.rm(dir, { recursive: true, force: true });
});
