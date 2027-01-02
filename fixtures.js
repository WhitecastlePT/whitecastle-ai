import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import {pathToFileURL} from 'node:url';


// Keep host provider settings and launch paths out of fixtures.
export function testEnv(home, bin = path.join(home, 'bin')) {
  return {
    HOME:home, USERPROFILE:home, LOCALAPPDATA:home, APPDATA:home,
    // Node on Windows needs the actual system directory during startup.
    XDG_DATA_HOME:path.join(home, 'data'),
    ...(process.platform === 'win32' ? {SystemRoot:process.env.SystemRoot,ProgramFiles:path.join(home,'Program Files')} : {}),
    PATH:bin, PATHEXT:'.COM;.EXE;.BAT;.CMD;.PS1', CI:'true', FORCE_COLOR:'0'
  };
}

const cli = path.resolve('cli.js');
const windows = process.platform === 'win32';
export function fixture(t, prefix = 'wcai São João ', {configured=true}={}) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(home, {recursive:true, force:true}));
  const project = path.join(home, 'app á');
  const vault = path.join(home, 'WhitecastleWorkspaces', 'demo');
  const bin = path.join(home, 'mock bin');
  for (const dir of [project,bin]) fs.mkdirSync(dir);
  const env = testEnv(home,bin);
  function invoke(args, {cwd=project, code=0, input, tty=false} = {}) {
    const argv = tty ? ['--import', pathToFileURL(path.join(home,'tty.mjs')).href, cli] : [cli];
    const r = spawnSync(process.execPath, [...argv,...args], {
      env:tty ? {...env,CI:''} : env, cwd, encoding:'utf8', input, timeout:10000
    });
    assert.equal(r.status, code, r.error?.message || r.stderr || r.stdout);
    return r;
  }
  // Exercise consent with isolated streams, including Windows CI without a console.
  fs.writeFileSync(path.join(home,'tty.mjs'),
    'for (const stream of [process.stdin, process.stdout, process.stderr]) stream.isTTY = true;');
  function mock(id, body) {
    const entry = {codex:'@openai/codex/bin/codex.js',claude:'@anthropic-ai/claude-code/cli.js',gemini:'@google/gemini-cli/bundle/gemini.js',
      npm:'npm/bin/npm-cli.js'}[id];
    const dest = windows ? path.join(bin, 'node_modules',entry) : path.join(bin,id);
    fs.mkdirSync(path.dirname(dest), {recursive:true});
    if (windows) fs.writeFileSync(path.join(bin,id+'.cmd'), '@exit /b 44');
    fs.writeFileSync(dest, '#!' + process.execPath + '\n' + body, {mode:0o700});
  }
  const provider = id => mock(id, [
    'const args = process.argv.slice(2);',
    'const input = !process.stdin.isTTY ? require("fs").readFileSync(0,"utf8") : null;',
    'console.log(JSON.stringify({id:"'+id+'",args,input,cwd:process.cwd()}));',
    'console.error("\\x1b[32mprovider diagnostic\\x1b[0m");',
    'process.exitCode = Number(process.env.MOCK_EXIT || 0);'
  ].join('\n'));
  const run = (...args) => invoke(args).stdout.trim();
  if(configured)run('setup','--non-interactive','--name','Demo User','--language','pt-PT');
  return {run,invoke,env,home,project,vault,bin,provider,mock};
}
