#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { runBuild } from './build.js';
import { runChecks } from './checks.js';
import { applyLesson, getLesson, loadLessons } from './lessons.js';
import {
  assertProject,
  createProject,
  exists,
  readProgress,
  resolveProjectDir,
  restoreFiles,
  templatePath,
  writeProgress,
} from './project.js';

const server = new McpServer({ name: 'a-better-engineer', version: '0.1.0' });

const text = t => ({ content: [{ type: 'text', text: t }] });
const fail = t => ({ content: [{ type: 'text', text: t }], isError: true });

const projectDirArg = z
  .string()
  .optional()
  .describe('Absolute path of the student project. Defaults to $ABE_PROJECT_DIR, or the workspace/ folder in this repo.');

/** Wraps a handler so thrown errors come back as tool errors instead of crashing. */
const safe = fn => async args => {
  try {
    return await fn(args);
  } catch (err) {
    return fail(err.message);
  }
};

/** Picks the lesson from the argument, or falls back to the one in progress. */
async function currentLesson(projectDir, lessonId) {
  const id = lessonId ?? (await readProgress(projectDir)).currentLesson;
  if (!id) throw new Error('No lesson in progress. Call start_lesson first, or pass lessonId.');
  return getLesson(id);
}

server.registerTool(
  'create_project',
  {
    title: 'Create the practice project',
    description:
      'Generates the Stencil task-board app that every lesson works on. Run this first, then `npm install` and `npm start` inside the project.',
    inputSchema: {
      projectDir: projectDirArg,
      overwrite: z.boolean().optional().describe('Replace an existing non-empty folder.'),
    },
  },
  safe(async ({ projectDir, overwrite }) => {
    const dir = resolveProjectDir(projectDir);
    await createProject(dir, { overwrite });
    return text(
      [
        `Created the Stencil task board at ${dir}.`,
        '',
        'Next steps:',
        `  cd ${dir}`,
        '  npm install',
        '  npm start        # opens the dev server with live reload',
        '',
        'Take a few minutes to read src/, then call list_lessons. Begin each lesson with learn_topic.',
      ].join('\n'),
    );
  }),
);

server.registerTool(
  'reset_project',
  {
    title: 'Reset the practice project',
    description: 'Restores the project source to the working version. Keeps node_modules. Clears the current lesson but keeps completed lessons.',
    inputSchema: { projectDir: projectDirArg },
  },
  safe(async ({ projectDir }) => {
    const dir = resolveProjectDir(projectDir);
    await assertProject(dir);
    await restoreFiles(dir);
    const progress = await readProgress(dir);
    await writeProgress(dir, { ...progress, currentLesson: null });
    return text(`Restored ${path.join(dir, 'src')} and ${path.join(dir, 'api', 'src')} to the working version.`);
  }),
);

server.registerTool(
  'list_lessons',
  {
    title: 'List lessons',
    description: 'Shows the lesson plan in order, with what is done and what is in progress.',
    inputSchema: { projectDir: projectDirArg },
  },
  safe(async ({ projectDir }) => {
    const progress = await readProgress(resolveProjectDir(projectDir));
    const lessons = await loadLessons();
    const lines = lessons.map(l => {
      const mark = progress.completed.includes(l.id) ? '[x]' : progress.currentLesson === l.id ? '[>]' : '[ ]';
      return `${mark} ${l.number}. ${l.title} (id: ${l.id})\n      ${l.summary}`;
    });
    return text(`Lesson plan\n\n${lines.join('\n')}\n\nFor each lesson: learn_topic to read the intro, then start_lesson to practise.`);
  }),
);

server.registerTool(
  'learn_topic',
  {
    title: 'Learn a topic',
    description:
      'Introduces the topic of a lesson: what it is, why it matters, a small example, key terms and questions to think about. Does not change any code. Use before start_lesson.',
    inputSchema: {
      lessonId: z.string().describe('Lesson id or number, for example "props" or "1".'),
      projectDir: projectDirArg,
    },
  },
  safe(async ({ lessonId, projectDir }) => {
    const lesson = await getLesson(lessonId);
    const dir = resolveProjectDir(projectDir);
    const progress = await readProgress(dir);
    const learned = progress.learned ?? [];
    // Remember the intro was read, but only inside an existing project (never create folders here).
    if (!learned.includes(lesson.id) && (await exists(path.join(dir, 'stencil.config.ts')))) {
      await writeProgress(dir, { ...progress, learned: [...learned, lesson.id] });
    }
    return text(
      [
        `Lesson ${lesson.number} intro`,
        '',
        lesson.intro.trim(),
        '',
        '---',
        `Worked example in your project: ${lesson.example}`,
        `When you are ready to practise, call start_lesson with lessonId "${lesson.id}". It will break the related code in your project for you to fix.`,
      ].join('\n'),
    );
  }),
);

server.registerTool(
  'start_lesson',
  {
    title: 'Start a lesson',
    description:
      'Recaps the concept (see learn_topic for the full intro), then breaks or removes code in the project for the student to fix. Only the files for this lesson are changed; they are reset first.',
    inputSchema: {
      lessonId: z.string().describe('Lesson id or number, for example "props" or "1".'),
      projectDir: projectDirArg,
    },
  },
  safe(async ({ lessonId, projectDir }) => {
    const dir = resolveProjectDir(projectDir);
    await assertProject(dir);
    const lesson = await getLesson(lessonId);
    await restoreFiles(dir, lesson.files);
    await applyLesson(lesson, dir);
    const progress = await readProgress(dir);
    await writeProgress(dir, { ...progress, currentLesson: lesson.id });
    const readIntro = (progress.learned ?? []).includes(lesson.id);
    return text(
      [
        `# Lesson ${lesson.number}: ${lesson.title}`,
        '',
        ...(readIntro ? [] : [`New to this topic? Call learn_topic with lessonId "${lesson.id}" for a full introduction first.`, '']),
        '## Concept',
        lesson.concept.trim(),
        '',
        '## Your task',
        lesson.task.trim(),
        '',
        '## Worked example',
        `${lesson.example} shows the same concept in a different setting. Lessons never change it.`,
        '',
        ...(lesson.files.length ? ['## Files changed', ...lesson.files.map(f => `- ${f}`), ''] : []),
        ...(lesson.sandbox ? ['## Practice folder', `${path.join(dir, lesson.sandbox)} (created fresh by start_lesson)`, ''] : []),
        '## Done when',
        ...lesson.checks.map(c => `- ${c.name}`),
        '',
        'Call check_work when you think you are done, or get_hint if you are stuck.',
      ].join('\n'),
    );
  }),
);

server.registerTool(
  'get_hint',
  {
    title: 'Get a hint',
    description: 'Returns a hint for the lesson. Level 1 is a nudge, the last level is close to the answer. Try level 1 first.',
    inputSchema: {
      level: z.number().int().min(1).optional().describe('Hint level, starting at 1.'),
      lessonId: z.string().optional().describe('Defaults to the lesson in progress.'),
      projectDir: projectDirArg,
    },
  },
  safe(async ({ level = 1, lessonId, projectDir }) => {
    const lesson = await currentLesson(resolveProjectDir(projectDir), lessonId);
    const n = Math.min(level, lesson.hints.length);
    const more = n < lesson.hints.length ? `\n\n(${lesson.hints.length - n} more hint level(s) available.)` : '';
    return text(`Hint ${n} of ${lesson.hints.length} for "${lesson.title}":\n\n${lesson.hints[n - 1]}${more}\n\nWorked example: ${lesson.example}`);
  }),
);

server.registerTool(
  'check_work',
  {
    title: 'Check work',
    description:
      'Checks the student fix for the lesson. Runs the lesson checks and, when dependencies are installed, a Stencil build.',
    inputSchema: {
      lessonId: z.string().optional().describe('Defaults to the lesson in progress.'),
      build: z.boolean().optional().describe('Also run `stencil build` (default true).'),
      projectDir: projectDirArg,
    },
  },
  safe(async ({ lessonId, build = true, projectDir }) => {
    const dir = resolveProjectDir(projectDir);
    await assertProject(dir);
    const lesson = await currentLesson(dir, lessonId);
    const results = await runChecks(lesson, dir);
    const lines = results.map(r => (r.pass ? `PASS  ${r.name}` : `FAIL  ${r.name}\n      ${r.detail}`));

    let buildOk = true;
    if (build) {
      const b = await runBuild(dir);
      if (b.ran) {
        buildOk = b.ok;
        lines.push(b.ok ? 'PASS  Project builds' : `FAIL  Project builds\n${b.output}`);
      } else {
        lines.push(`SKIP  Project builds (${b.output})`);
      }
    }

    const passed = results.every(r => r.pass) && buildOk;
    if (passed) {
      const progress = await readProgress(dir);
      const completed = progress.completed.includes(lesson.id) ? progress.completed : [...progress.completed, lesson.id];
      await writeProgress(dir, { ...progress, currentLesson: null, completed });
      lines.push('', `Lesson ${lesson.number} complete.`, '', '## Why this matters', lesson.takeaway.trim());
    } else {
      lines.push('', 'Not there yet. Fix the FAIL lines above, or call get_hint.');
    }
    return text(`Lesson ${lesson.number}: ${lesson.title}\n\n${lines.join('\n')}`);
  }),
);

server.registerTool(
  'show_solution',
  {
    title: 'Show solution',
    description: 'Shows the working version of the files a lesson changed. Use after a real attempt, to compare.',
    inputSchema: {
      lessonId: z.string().optional().describe('Defaults to the lesson in progress.'),
      projectDir: projectDirArg,
    },
  },
  safe(async ({ lessonId, projectDir }) => {
    const lesson = await currentLesson(resolveProjectDir(projectDir), lessonId);
    const parts = [];
    for (const rel of lesson.files) {
      const code = await fs.readFile(templatePath(rel), 'utf8');
      parts.push(`### ${rel}\n\n\`\`\`${path.extname(rel).slice(1)}\n${code}\`\`\``);
    }
    if (lesson.solution) parts.push(lesson.solution.trim());
    return text(`Reference solution for lesson ${lesson.number}: ${lesson.title}\n\n${parts.join('\n\n')}`);
  }),
);

await server.connect(new StdioServerTransport());
