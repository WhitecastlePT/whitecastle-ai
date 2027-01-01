import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { stripVTControlCharacters } from 'node:util';
import { checkProject } from './projects.js';
import { testEnv } from './fixtures.js';

const repo = fs.realpathSync('.');
function fixture(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'wcai ação '));
  t.after(() => fs.rmSync(home, {recursive:true, force:true}));
  const env = testEnv(home,home);
  const file = path.join(home,'.whitecastle-ai','profile.json');
  function invoke(cwd, args, code=0) {
    const result = spawnSync(process.execPath,[path.join(repo,'cli.js'), ...args],
      {cwd, env, encoding:'utf8', timeout:10000});
    assert.equal(result.status,code,result.error?.message || result.stderr || result.stdout);
    return result.stdout + result.stderr;
  }
  return {home, env, file, invoke, run:(...args)=>invoke(repo,args)};
}

test('self registration keeps private history outside the checkout', t=>{
  const {home, invoke, run} = fixture(t);
  const files = fs.readdirSync(repo);
  run('init','whitecastle-ai');
  assert.match(run('status'),/whitecastle-ai/);
  run('session','Check Unicode');
  assert.match(run('resume'),/Check Unicode/);
  run('memory','add','ação');
  assert.match(run('memory','search','ação'),/ação/);
  assert.deepEqual(fs.readdirSync(repo),files);
  for (const dir of [home, path.parse(home).root, path.join(home,'.whitecastle-ai'),
      path.join(home,'WhitecastleWorkspaces'), path.join(repo,'docs'),path.dirname(repo),
      process.platform==='win32' ? process.env.SystemRoot : '/etc']) {
    assert.match(invoke(dir,['init','blocked'],1),/separate project/);
  }
  if (process.platform==='win32') {
    assert.match(invoke(repo.toUpperCase(),['init','again'],1),/already registered/);
  }
});

test('automated setup is validated and preserves profile fields', t=>{
  const {run, file, invoke} = fixture(t);
  run();
  assert.ok(!fs.existsSync(file));
  for (const name of ['minimal','developer','researcher','full','custom']) {
    run('setup','--non-interactive','--name','Demo','--profile',name,'--language','pt-pt');
    assert.equal(JSON.parse(fs.readFileSync(file)).profile,name);
  }
  run('configure','--integrations','git,python,git');
  run('setup','Demo User');
  const before = fs.readFileSync(file,'utf8');
  assert.deepEqual(JSON.parse(before),{name:'Demo User',language:'pt-PT',profile:'custom',integrations:['git','python']});
  for (const args of [['--profile','other'],['--integrations','unknown'],['--language','123']]) {
    invoke(repo,['configure',...args],1);
  }
  assert.equal(fs.readFileSync(file,'utf8'),before);
});

test('wizard reads answers and refuses incomplete input', t=>{
  const {env} = fixture(t);
  const script = `import {configure} from './setup.js';
    console.log(JSON.stringify(await configure([], {name:'Demo',language:'en'}, a=>a[0], true)))`;
  const ask = input=>spawnSync(process.execPath,['--input-type=module','-e',script],
    {env,encoding:'utf8',input,timeout:10000});
  const result = ask('Reader\npt-PT\nresearcher\nobsidian\n');
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/"integrations":\["obsidian"\]/);
  assert.equal(ask('Reader\n').status,1);
});

test('provider discovery inspects executable names without launching them', t=>{
  const {home,env,run,invoke} = fixture(t);
  const windows = process.platform==='win32';
  fs.writeFileSync(path.join(home,windows?'codex.cmd':'codex'),
    windows?'@echo executed > "%USERPROFILE%\\ran"':'#!/bin/sh\necho executed > "$HOME/ran"',{mode:0o700});
  assert.equal(run('providers'),run('provider','list'));
  env.FORCE_COLOR='0';
  const plain = run('provider','detect');
  assert.doesNotMatch(plain,/\x1b/);
  assert.match(plain,/OpenAI Codex CLI - detected/);
  assert.match(plain,/Claude Code - not detected/);
  env.FORCE_COLOR='1';
  const color = run('provider','detect');
  assert.match(color,/\x1b\[/);
  assert.equal(stripVTControlCharacters(color),plain);
  run('provider','use','codex');
  invoke(repo,['provider','use','unknown'],1);
  assert.match(run('provider','status'),/codex .*Authentication unchecked/);
  assert.ok(!fs.existsSync(path.join(home,'ran')));
  assert.match(run('doctor'),/Free memory:.*MiB/);
});

test('migration filters noise before discovery and direct preview', t=>{
  const {home,run,invoke} = fixture(t);
  run('init','review');
  const source = path.join(home,'Unknown notebook');
  fs.mkdirSync(source);
  fs.writeFileSync(path.join(source,'note.markdown'),'review');
  for (const dir of ['cache','generated','tmp','node_modules','credentials','coverage','__pycache__']) {
    const blocked = path.join(source,dir);
    fs.mkdirSync(blocked);
    fs.writeFileSync(path.join(blocked,'CLAUDE.md'),'ignored');
    invoke(repo,['migrate','--source',blocked],1);
  }
  for(const name of ['CHANGELOG.md','release-notes.md','secret.agent.md','draft.tmp.md']) {
    fs.writeFileSync(path.join(source,name),'ignored');
  }
  const found = run('migrate','--root',source);
  assert.match(found,/Possible notebook/);
  assert.doesNotMatch(found,/CLAUDE|secret/);
  assert.match(run('migrate','--source',source),/Files: 1 Unique contents: 1/);
});

test('invalid or locked profiles are never overwritten or printed', t=>{
  const {file,run,invoke} = fixture(t);
  run('setup','Demo');
  for (const data of ['private-fragment', 'null', '[]', '{"name":"Demo","language":"en","integrations":42}']) {
    fs.writeFileSync(file,data);
    const output=invoke(repo,['provider','use','local'],1);
    assert.match(output,/Invalid (JSON|profile)/);
    assert.doesNotMatch(output,/private-fragment/);
    assert.equal(fs.readFileSync(file,'utf8'),data);
  }
  const saved=JSON.stringify({name:'Demo',futureField:42});
  fs.writeFileSync(file,saved);
  invoke(repo,['setup','Demo','--profile','full'],1);
  const lock=path.join(path.dirname(file),'profile.lock');
  fs.mkdirSync(lock);
  assert.match(invoke(repo,['language','fr'],1),/locked/);
  assert.equal(fs.readFileSync(file,'utf8'),saved);
  fs.rmdirSync(lock);
  run('provider','use','local');
  assert.deepEqual(JSON.parse(fs.readFileSync(file)),{name:'Demo',language:'en',futureField:42,provider:'local'});
});

test('tool detection ignores relative directories and non-executables', t=>{
  const {env,home,invoke}=fixture(t);
  const dir=path.join(home,'working');
  fs.mkdirSync(dir);
  const link=path.join(home,'alias');
  fs.symlinkSync(dir,link,'junction');
  env.PATH=['.',dir,link,home].join(path.delimiter);
  const windows=process.platform==='win32';
  fs.writeFileSync(path.join(dir,windows?'codex.cmd':'codex'),'',{mode:0o700});
  fs.writeFileSync(path.join(home,'claude'),'',{mode:0o600});
  const result=stripVTControlCharacters(invoke(dir,['provider','detect']));
  assert.match(result,/Codex CLI - not detected/);
  assert.match(result,/Claude Code - not detected/);
});

test('diagnostics ignore Store launcher stubs and literal Unix PATH quotes', t=>{
  const {home,env,run}=fixture(t);
  const windows=process.platform==='win32';
  const dir=path.join(home,'WindowsApps');
  fs.mkdirSync(dir);
  const file=path.join(dir,windows?'python.exe':'python');
  fs.writeFileSync(file,'',{mode:0o700});
  env.PATH='"'+dir+'"';
  assert.match(stripVTControlCharacters(run('doctor')),/python not detected/);
  fs.writeFileSync(file,'synthetic');
  env.PATH=dir;
  assert.match(stripVTControlCharacters(run('doctor')),/python detected/);
});

test('migration refuses excluded ancestors even when the temp environment points inside them', t=>{
  const {home,env,invoke}=fixture(t);
  const other=fs.mkdtempSync(path.join(os.tmpdir(),'outside-'));
  t.after(()=>fs.rmSync(other,{recursive:true,force:true}));
  const scratch=path.join(other,'.ssh','scratch');
  const source=path.join(scratch,'notes');
  fs.mkdirSync(source,{recursive:true});
  env.TEMP=env.TMP=env.TMPDIR=scratch;
  assert.match(invoke(home,['migrate','--root',source],1),/excluded folders/);
});

test('migration skips quoted credentials, sanitizes output and detects damaged batches', t=>{
  const {home,run,invoke}=fixture(t);
  run('init','review');
  const source=path.join(home,'notes');
  fs.mkdirSync(source);
  fs.writeFileSync(path.join(source,'note.md'),'text\u009b31m\u202eexample');
  fs.writeFileSync(path.join(source,'data.md'),JSON.stringify({api_key:'synthetic'}));
  const preview=run('migrate','--source',source);
  assert.match(preview,/Files: 1 Unique contents: 1/);
  const plan=preview.match(/Plan: (\w+)/)[1];
  const apply=['migrate','--source',source,'--apply',plan];
  run(...apply);
  const output=run('memory','search','example');
  assert.match(output,/example/);
  assert.doesNotMatch(output,/[\u009b\u202e]/);
  const batch=path.join(home,'WhitecastleWorkspaces','review','Imports',plan);
  const note=path.join(batch,fs.readdirSync(batch).find(n=>/^[a-f0-9]{64}\.md$/.test(n)));
  fs.writeFileSync(note,'manual edit');
  assert.match(invoke(repo,apply,1),/Import conflict/);
  assert.equal(fs.readFileSync(note,'utf8'),'manual edit');
  fs.unlinkSync(path.join(batch,'manifest.json'));
  assert.match(invoke(repo,apply,1),/Import conflict/);
});

test('package and system roots stay protected across path conventions', t=>{
  const {home}=fixture(t);
  const options={home,state:path.join(home,'.whitecastle-ai'),vaults:path.join(home,'WhitecastleWorkspaces')};
  const installed=path.join(home,'NODE_MODULES','package');
  assert.throws(()=>checkProject(installed,{...options,packageDir:installed}),/separate project/);
  if(process.platform!=='win32'){
    for (const root of ['/mnt/c','/mnt/d/Windows/System32','/mnt/c/Program Files/App','/usr/lib']) {
      assert.throws(()=>checkProject(root,{...options,packageDir:repo}),/separate project/);
    }
  }
});

function distribution(home) {
  const pkg=JSON.parse(fs.readFileSync('package.json'));
  const files=new Set([...pkg.files,'package.json','README.md']);
  assert.equal(pkg.private,true);
  assert.equal(pkg.license,undefined);
  assert.equal(files.has('architecture.png'),false);
  assert.ok(fs.statSync('architecture.png').isFile());
  const dest=path.join(home,'distribution');
  for (const name of files){
    assert.match(name,/^(?:[\w.-]+|docs\/[A-Z]+\.md)$/);
    assert.doesNotMatch(name,/\.test\.|profile\.json|projects\.json|^typescript$/);
    const out=path.join(dest,name);
    fs.mkdirSync(path.dirname(out),{recursive:true});
    fs.copyFileSync(name,out);
    if(name.endsWith('.md')){
      for (const [,link] of fs.readFileSync(name,'utf8').matchAll(/\]\(([^)]+)\)/g)){
        if(!link.includes('://'))assert.ok(files.has(path.posix.join(path.posix.dirname(name),link)),link);
      }
    }
  }
  return {dest,pkg};
}

test('npm allowlist covers runtime and local documentation without private state', t=>{
  const {home,env}=fixture(t);
  const {dest,pkg}=distribution(home);
  for(const entry of new Set(Object.values(pkg.bin))){
    assert.ok(fs.readFileSync(path.join(dest,entry),'utf8').startsWith('#!/usr/bin/env node\n'));
    const version=spawnSync(process.execPath,[entry,'--version'],{cwd:dest,env,encoding:'utf8'});
    assert.equal(version.stdout.trim(),pkg.version,version.stderr);
  }
});

test('source launcher handles absent and old Node, then starts and resumes without npm', t=>{
  const {home,file}=fixture(t);
  const {dest,pkg}=distribution(home);
  assert.equal(pkg.engines.node,'>=22');
  const windows=process.platform==='win32';
  const shell=windows ? path.join(process.env.SystemRoot,'System32','cmd.exe') : '/bin/bash';
  const args=windows ? ['/d','/c','start.cmd'] : ['./start.sh'];
  const bin=path.join(home,'runtime only');
  fs.mkdirSync(bin);
  const env=testEnv(home,bin);
  function launch(code,input) {
    const r=spawnSync(shell,args,{cwd:dest,env,input,encoding:'utf8',timeout:15000});
    assert.equal(r.status,code,r.error?.message || r.stderr || r.stdout);
    return r;
  }
  assert.match(launch(1).stderr,/Node\.js 22\+.*No setup started/);
  const runtime=path.join(bin,windows?'node.exe':'node');
  if(windows) fs.copyFileSync(process.execPath,runtime);
  else fs.symlinkSync(process.execPath,runtime);
  const preload=path.join(home,'terminal.cjs');
  fs.writeFileSync(preload,[
    'if (process.env.OLD_NODE) {',
    '  Object.defineProperty(process,"version",{value:"v20.0.0"});',
    '  Object.defineProperty(process.versions,"node",{value:"20.0.0"});',
    '}',
    'for (const stream of [process.stdin,process.stdout,process.stderr]) stream.isTTY=true;'
  ].join('\n'));
  env.NODE_OPTIONS='--require "'+preload.replaceAll('\\','/')+'"';
  env.OLD_NODE='1';
  assert.match(launch(1).stderr,/nodejs\.org/);
  delete env.OLD_NODE;
  launch(0);
  assert.ok(!fs.existsSync(file));
  delete env.CI;
  const first=launch(0,'Reader\npt-PT\nminimal\nnone\n');
  assert.match(first.stdout,/local notebook works without npm/);
  assert.match(first.stdout,/No integrations selected/);
  const saved=fs.readFileSync(file,'utf8');
  assert.equal(JSON.parse(saved).language,'pt-PT');
  const project=path.join(home,'sample project');
  fs.mkdirSync(project);
  function run(...args) {
    const r=spawnSync(process.execPath,[path.join(dest,'cli.js'),...args],
      {env,cwd:project,encoding:'utf8',timeout:10000});
    assert.equal(r.status,0,r.error?.message || r.stderr || r.stdout);
    return r.stdout;
  }
  run('init','sample');
  run('memory','add','Local notebook test');
  run('session','save','Reviewed startup test');
  const before=fs.statSync(file,{bigint:true});
  const repeated=run('setup','--non-interactive');
  assert.match(repeated,/Saved profile: minimal/);
  assert.equal(fs.statSync(file,{bigint:true}).ino,before.ino);
  const again=launch(0);
  assert.match(again.stdout,/Reader/);
  assert.doesNotMatch(again.stdout,/Display name|Saved profile/);
  assert.equal(fs.readFileSync(file,'utf8'),saved);
  assert.match(run('memory','search','notebook'),/Local notebook test/);
  assert.match(run('session','resume'),/Reviewed startup test/);
  assert.match(run('install','--profile','--dry-run'),/No integrations selected/);
});
