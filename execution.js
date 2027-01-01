import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { inspectTool } from './diagnostics.js';

export function executable(tool) {
  return inspectTool(tool).command;
}

export async function withPrompt(dialog) {
  if (!process.stdin.isTTY || !process.stderr.isTTY || process.env.CI) return;
  const rl = createInterface({input:process.stdin, output:process.stderr});
  const lines = rl[Symbol.asyncIterator]();
  try {
    rl.once('SIGINT', () => { process.exitCode = 130; rl.close(); });
    return await dialog(async message => {
      process.stderr.write(message);
      const line = await lines.next();
      if (!line.done && process.exitCode !== 130) return line.value.trim();
    });
  } finally {
    rl.close();
  }
}

export function promptLine(message) {
  return withPrompt(ask => ask(message));
}

export async function confirm(message) {
  return /^(y|yes)$/i.test(await promptLine(message + ' [y/N] ') ?? '');
}

function askTimeout() {
  const value = process.env.WCAI_ASK_TIMEOUT_MS;
  if (value === undefined) return 0;
  if (!/^\d+$/.test(value) || Number(value) > 2147483647) {
    throw Error('Set WCAI_ASK_TIMEOUT_MS to an integer from 0 to 2147483647 (0 disables it).');
  }
  return Number(value);
}

export function run([file, ...args], input, {oneShot = false, ...options} = {}) {
  const timeout = oneShot ? askTimeout() : 0;
  const stdio = input === undefined ? 'inherit' : ['pipe', 'inherit', 'inherit'];
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, {...options, shell:false, stdio});
    let cancelled, grace;
    const timer = timeout ? setTimeout(() => cancel(124, 'SIGTERM'), timeout) : undefined;
    function cancel(status, signal) {
      if (child.exitCode !== null || child.signalCode !== null) return;
      if (cancelled) return child.kill('SIGKILL');
      cancelled = status;
      clearTimeout(timer);
      if (status === 124) console.error('Request timed out after ' + timeout + ' ms.');
      child.kill(signal);
      // Only escalate after explicit cancellation of a one-shot request.
      grace = setTimeout(() => child.kill('SIGKILL'), 2000);
    }
    function interrupt() {
      if (oneShot) return cancel(130, 'SIGINT');
      // Foreground chat owns Ctrl+C, including multiline input and raw mode.
      if (process.platform !== 'win32' && !process.stdin.isTTY) child.kill('SIGINT');
    }
    function terminate() {
      if (oneShot) return cancel(143, 'SIGTERM');
      child.kill('SIGTERM');
    }
    process.on('SIGINT', interrupt);
    process.on('SIGTERM', terminate);
    let error;
    child.on('error', e => { error = e; });
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      clearTimeout(grace);
      process.off('SIGINT', interrupt);
      process.off('SIGTERM', terminate);
      if (cancelled) return resolve(cancelled);
      if (error) return reject(Error('Could not launch ' + path.basename(file) + ' (' + error.code + '). Check PATH and permissions.'));
      // Windows reports STATUS_CONTROL_C_EXIT as a numeric status.
      if (process.platform === 'win32' && (code >>> 0) === 0xc000013a) return resolve(130);
      resolve(code ?? 128 + (os.constants.signals[signal] ?? 1));
    });
    if (child.stdin) {
      child.stdin.on('error', e => { if (e.code !== 'EPIPE') error = e; });
      child.stdin.end(input, 'utf8');
    }
  });
}
