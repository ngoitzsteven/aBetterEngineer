import { spawn } from 'node:child_process';
import path from 'node:path';
import { exists } from './project.js';

/** Runs `stencil build` in the project if dependencies are installed. */
export async function runBuild(projectDir, timeoutMs = 120_000) {
  const bin = path.join(projectDir, 'node_modules', '.bin', process.platform === 'win32' ? 'stencil.cmd' : 'stencil');
  if (!(await exists(bin))) {
    return { ran: false, ok: false, output: 'Skipped: run `npm install` in the project to enable the build check.' };
  }
  return new Promise(resolve => {
    const child = spawn(bin, ['build'], { cwd: projectDir, shell: process.platform === 'win32' });
    let output = '';
    child.stdout.on('data', d => (output += d));
    child.stderr.on('data', d => (output += d));
    const timer = setTimeout(() => child.kill(), timeoutMs);
    child.on('close', code => {
      clearTimeout(timer);
      // Strip ANSI colours so the output is readable in chat.
      const clean = output.replace(/\x1b\[[0-9;]*m/g, '');
      resolve({ ran: true, ok: code === 0, output: clean.split('\n').slice(-40).join('\n') });
    });
  });
}
