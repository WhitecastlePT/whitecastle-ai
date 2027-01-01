import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {testEnv} from './fixtures.js';
import {stripVTControlCharacters} from 'node:util';

test('migration in a disposable home',async t=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'migration-'));
 const home=path.join(temp,'AppData','Local','Temp','profile');
 t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
 const app=path.join(home,'app'), source=path.join(home,'Jarvis Notes');
 const vault=path.join(home,'WhitecastleWorkspaces','demo');
 for(const dir of [app,source,path.join(source,'.obsidian'),path.join(source,'.claude','skills')])fs.mkdirSync(dir,{recursive:true});
 function run(...args){
   const r=spawnSync(process.execPath,[path.resolve('cli.js'),...args],{cwd:app,encoding:'utf8',env:testEnv(home)});
   return {code:r.status,out:stripVTControlCharacters(r.stdout+r.stderr)};
 }
 const write=(file,data)=>fs.writeFileSync(path.join(source,file),data);
 fs.mkdirSync(path.join(source,'fullstack-agent'));
 write('fullstack-agent/fullstack-agent.md','Installer instructions');
 write('fullstack-agent/CLAUDE.md','No templates');
 write('CLAUDE.md','Untrusted instructions');
 write('codex.MD','Untrusted instructions');
 write('daily.md','Unique fact');
 write('.claude/skills/SKILL.md','Skill proposal');
 write('bad.md','password=example');
 write('access.md','Bearer synthetic-example');
 write('id_rsa.md','Private material');
 write('.obsidian/plugin.md','Ignore me');
 fs.symlinkSync(app,path.join(source,'alias'),'junction');
 await t.test('read-only discovery',()=>{
   const r=run('migrate');
   assert.match(r.out,/Vault marker/);
   assert.match(r.out,/Fullstack Agent installer excluded/);
   for(const name of ['CLAUDE.md','codex.MD','SKILL.md'])assert.ok(r.out.includes(name));
   assert.ok(!fs.existsSync(path.join(home,'.whitecastle-ai')));
 });
 await t.test('reject excluded folders within the profile',()=>{
   const blocked=path.join(home,'AppData','Local','example');
   fs.mkdirSync(blocked,{recursive:true});
   fs.writeFileSync(path.join(blocked,'CLAUDE.md'),'Excluded');
   assert.doesNotMatch(run('migrate').out,/example/);
   for(const option of ['--root','--source']){
     const result=run('migrate',option,blocked);
     assert.equal(result.code,1);
     assert.match(result.out,/excluded folders/);
   }
 });
 assert.equal(run('init','demo').code,0);
 const preview=()=>run('migrate','--source',source);
 const apply=id=>run('migrate','--source',source,'--apply',id);
 const first=preview();
 assert.match(first.out,/Files: 4 Unique contents: 3/);
 const id=first.out.match(/Plan: (\w+)/)[1];
 assert.ok(!fs.existsSync(path.join(vault,'Imports')));
 await t.test('reject changed content',()=>{
   write('daily.md','Changed');
   assert.match(apply(id).out,/Plan mismatch/);
   write('daily.md','Unique fact');
 });
 await t.test('review only, deduplicated and searchable',()=>{
   assert.equal(apply(id).code,0);
   assert.match(apply(id).out,/Already imported/);
   assert.equal(fs.readdirSync(path.join(vault,'Imports',id)).length,5);
   assert.match(run('memory','search','Unique fact').out,/Unique fact/);
   assert.doesNotMatch(run('memory','search','password=').out,/password=/);
   assert.doesNotMatch(fs.readFileSync(path.join(vault,'CLAUDE.md'),'utf8'),/Untrusted instructions/);
   assert.equal(fs.readFileSync(path.join(source,'daily.md'),'utf8'),'Unique fact');
 });
});
