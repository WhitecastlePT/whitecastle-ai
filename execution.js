import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { inspectTool } from './diagnostics.js';

export function executable(tool) {
  return inspectTool(tool).command;
}

export async function withPrompt(dialog, signal, interrupt) {
  if (signal?.aborted || !process.stdin.isTTY || !process.stderr.isTTY || process.env.CI) return;
  const rl = createInterface({input:process.stdin, output:process.stderr});
  const lines = rl[Symbol.asyncIterator]();
  const stop = () => rl.close();
  signal?.addEventListener('abort',stop,{once:true});
  try {
    rl.once('SIGINT', () => { process.exitCode = 130; interrupt?.(); rl.close(); });
    return await dialog(async message => {
      process.stderr.write(message);
      const line = await lines.next();
      if (!signal?.aborted && !line.done && process.exitCode !== 130) return line.value.trim();
    });
  } finally {
    signal?.removeEventListener('abort',stop);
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

export async function run(...args) {
  return (await runProcess(...args)).exitCode;
}

export function runProcess([file, ...args], input, {oneShot = false, signal, capture=false, ...options} = {}) {
  if (signal?.aborted) return Promise.resolve({status:'cancelled',exitCode:130});
  const timeout = oneShot ? askTimeout() : 0;
  const stdio = input === undefined ? 'inherit' : ['pipe', capture?'pipe':'inherit', 'inherit'];
  return new Promise((resolve, reject) => {
    const controller = new AbortController();
    const child = spawn(file, args, {...options, shell:false, stdio});
    let cancelled, grace;
    const timer = timeout ? setTimeout(() => cancel(124), timeout) : undefined;
    function cancel(status) {
      if (child.exitCode !== null || child.signalCode !== null) return;
      if (controller.signal.aborted) return child.kill('SIGKILL');
      controller.abort(status);
    }
    controller.signal.addEventListener('abort', () => {
      cancelled = controller.signal.reason;
      clearTimeout(timer);
      if (cancelled === 124) console.error('Request timed out after ' + timeout + ' ms.');
      child.kill(cancelled === 130 && oneShot ? 'SIGINT' : 'SIGTERM');
      grace = setTimeout(() => child.kill('SIGKILL'), 2000);
    }, {once:true});
    const abort = () => cancel(130);
    signal?.addEventListener('abort',abort,{once:true});
    if (signal?.aborted) abort();
    function interrupt() {
      if (oneShot) return cancel(130);
      // Foreground chat owns Ctrl+C, including multiline input and raw mode.
      if (process.platform !== 'win32' && !process.stdin.isTTY) child.kill('SIGINT');
    }
    function terminate() {
      if (oneShot || signal) return cancel(143);
      child.kill('SIGTERM');
    }
    process.on('SIGINT', interrupt);
    process.on('SIGTERM', terminate);
    let error;
    const chunks=[];
    let bytes=0;
    if(capture)child.stdout.on('data',chunk=>{
      bytes+=chunk.length;
      if(bytes>8*1024*1024){
        error=Error('Provider event stream exceeded 8 MiB.');
        child.kill('SIGKILL');
      }else chunks.push(chunk);
    });
    child.on('error', e => { error = e; });
    child.once('close', (code, childSignal) => {
      clearTimeout(timer);
      clearTimeout(grace);
      signal?.removeEventListener('abort',abort);
      process.off('SIGINT', interrupt);
      process.off('SIGTERM', terminate);
      if (cancelled) return resolve({status:cancelled === 124 ? 'timeout' : 'cancelled',exitCode:cancelled});
      if (bytes>8*1024*1024)return reject(error);
      if (error) return reject(Error('Could not launch ' + path.basename(file) + ' (' + error.code + '). Check PATH and permissions.'));
      // Windows reports STATUS_CONTROL_C_EXIT as a numeric status.
      const exitCode = process.platform === 'win32' && (code >>> 0) === 0xc000013a ?
        130 : code ?? 128 + (os.constants.signals[childSignal] ?? 1);
      resolve({status:exitCode === 0 ? 'completed' : [130,143].includes(exitCode) ? 'cancelled' : 'failed',exitCode,
        ...(capture?{output:Buffer.concat(chunks).toString('utf8')}:{})});
    });
    if (child.stdin) {
      child.stdin.on('error', e => { if (e.code !== 'EPIPE') error = e; });
      child.stdin.end(cancelled ? undefined : input, 'utf8');
    }
  });
}
