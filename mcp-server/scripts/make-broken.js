#!/usr/bin/env node
// Regenerates the broken API files of the back-end lessons from the working API (api-server/).
//
// Each back-end lesson has a breaks.txt next to its lesson.js, a list of edits:
//
//   @@ api/src/app.js
//   <<<<<<< working
//   lines exactly as they are in api-server/src/app.js
//   =======
//   what the broken version has instead (may be empty)
//   >>>>>>> broken
//
// Every working block must appear exactly once in the file. Run this after changing api-server/ so
// every lesson keeps breaking the current code, not an old copy of it.
//
//   node scripts/make-broken.js          rewrite the broken files
//   node scripts/make-broken.js --check  fail if any broken file is out of date (npm test runs this)
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LESSONS_DIR, templatePath } from '../src/project.js';

/** Parses breaks.txt into { 'api/src/app.js': [[from, to], ...] }. */
export function parseBreaks(text) {
  const breaks = {};
  let file;
  let block;
  for (const line of text.split('\n')) {
    if (block) {
      if (line === '=======' && block.part === 'from') block.part = 'to';
      else if (line === '>>>>>>> broken') {
        breaks[file].push([block.from.join('\n'), block.to.join('\n')]);
        block = undefined;
      } else block[block.part].push(line);
    } else if (line.startsWith('@@ ')) {
      file = line.slice(3).trim();
      breaks[file] ??= [];
    } else if (line === '<<<<<<< working') {
      if (!file) throw new Error('breaks.txt: an edit before the first "@@ <file>" line');
      block = { part: 'from', from: [], to: [] };
    }
  }
  if (block) throw new Error('breaks.txt: an edit has no ">>>>>>> broken" line');
  return breaks;
}

export async function buildBrokenFiles() {
  const out = [];
  for (const name of (await fs.readdir(LESSONS_DIR)).sort()) {
    const source = await fs.readFile(path.join(LESSONS_DIR, name, 'breaks.txt'), 'utf8').catch(() => null);
    if (source === null) continue;
    const breaks = parseBreaks(source);
    for (const [rel, edits] of Object.entries(breaks)) {
      let text = await fs.readFile(templatePath(rel), 'utf8');
      for (const [from, to] of edits) {
        const count = text.split(from).length - 1;
        if (count !== 1) throw new Error(`${name}/breaks.txt, ${rel}: expected 1 match, found ${count}, for:\n${from.slice(0, 200)}`);
        text = text.replace(from, () => to);
      }
      out.push({ lesson: name, rel, file: path.join(LESSONS_DIR, name, 'broken', rel), text });
    }
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const check = process.argv.includes('--check');
  let stale = 0;
  for (const { lesson, rel, file, text } of await buildBrokenFiles()) {
    const current = await fs.readFile(file, 'utf8').catch(() => null);
    if (current === text) continue;
    if (check) {
      console.error(`Out of date: ${lesson}/broken/${rel}`);
      stale += 1;
    } else {
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, text);
      console.log(`Wrote ${lesson}/broken/${rel}`);
    }
  }
  if (stale) {
    console.error('Run: node scripts/make-broken.js');
    process.exit(1);
  }
}
