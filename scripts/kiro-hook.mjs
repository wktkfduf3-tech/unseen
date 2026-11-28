#!/usr/bin/env node

import { spawn } from 'child_process';
import { appendFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const hookLogPath = join(__dirname, '..', '.kiro', 'hooks-fired.log');

async function runHook(name, command, args) {
  const startMs = Date.now();
  
  return new Promise((resolve) => {
    const proc = spawn(command, args, {
      cwd: join(__dirname, '..'),
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: true,
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    proc.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    proc.on('close', (code) => {
      const durationMs = Date.now() - startMs;
      const output = stdout + stderr;
      const lines = output.split('\n');
      const tail = lines.slice(-11).join('\n').trim();

      if (tail) {
        console.error(tail);
      }

      const timestamp = new Date().toISOString();
      const logLine = `${timestamp} ${name} ${code} ${durationMs}ms\n`;
      appendFileSync(hookLogPath, logLine, 'utf-8');

      resolve(code);
    });
  });
}

const args = process.argv.slice(2);
const dashIdx = args.indexOf('--');

if (dashIdx === -1 || dashIdx === 0) {
  console.error('Usage: kiro-hook.mjs <name> -- <command> [args...]');
  process.exit(1);
}

const name = args[0];
const cmdArgs = args.slice(dashIdx + 1);
const command = cmdArgs[0];
const cmdArguments = cmdArgs.slice(1);

runHook(name, command, cmdArguments).then((code) => {
  process.exit(code);
});
