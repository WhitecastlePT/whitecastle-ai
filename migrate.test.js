import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {fixture,testEnv} from './fixtures.js';
import {stripVTControlCharacters} from 'node:util';

test('vault plans isolate sources and group verified snapshots only on explicit recall',t=>{
 const {home,vault,invoke,run}=fixture(t);
 run('init','demo');
 const root=path.join(home,'Library');
 const preview=['migrate','--vaults',root];
 function write(name,text){
   const file=path.join(root,name);
   fs.mkdirSync(path.dirname(file),{recursive:true});
   fs.writeFileSync(file,text);
   return file;
 }
 write('outside.md','Outside');
 assert.match(invoke(preview,{code:1}).stderr,/No Obsidian/);
 const body='---\ntags: [Segurança, login]\n---\n# Autenticação\nUse [[Identity]] #login\n~~~\n# Ignored\n~~~';
 for(const name of ['Team/A','Other/A']){
   write(name+'/.obsidian/plugin.md','Plugin');
   write(name+'/access.md',body);
 }
 write('Team/A/.trash/private.md','Private');
 write('Team/A/control.md','\x1b[31m');
 const extra=write('Team/A/extra.md','plain');
 const first=run(...preview);
 assert.match(first,/Obsidian vaults: 2/);
 assert.match(first,/Files: 3 Unique contents: 2/);
 assert.doesNotMatch(first,/outside.md|plugin.md|private.md|Ignored/);
 const plan=text=>text.match(/Plan: (\w+)/)[1];
 fs.writeFileSync(extra,'---\ntags:\n  - login\n---');
 assert.match(invoke([...preview,'--apply',plan(first)],{code:1}).stderr,/Plan mismatch/);
 assert.equal(fs.existsSync(path.join(vault,'Imports')),false);
 const token=plan(run(...preview));
 run(...preview,'--apply',token);
 assert.match(run(...preview,'--apply',token),/Already imported/);
 assert.equal(fs.readFileSync(path.join(root,'Team/A/access.md'),'utf8'),body);
 const topics=(...query)=>run('migrate','--topics',...query);
 assert.match(topics(),/Identity/);
 assert.match(topics('login'),/login \(2\)/);
 assert.equal(topics('autenticacao').match(/access.md":4/g).length,2);
 assert.doesNotMatch(run('recall','autenticacao'),/access.md/);
 invoke(['migrate','--topics','--all'],{code:1});
 const batch=path.join(vault,'Imports',token);
 const manifest=JSON.parse(fs.readFileSync(path.join(batch,'manifest.json')));
 fs.writeFileSync(path.join(batch,manifest.files[0].sha256+'.md'),'# altered');
 const result=invoke(['migrate','--topics','seguranca']);
 assert.match(result.stderr,/Import records skipped: 2/);
 assert.match(result.stdout,/No matches/);
});

test('Jarvis discovery and preview separate agent, vault, native memory and project sources',t=>{
 const {home,project,vault,run}=fixture(t);
 run('init','demo');
 const agent=path.join(home,'renamed-agent');
 const library=path.join(home,'Work notes');
 const pointer=path.join(home,'.claude','projects','example','memory','MEMORY.md');
 const files=new Map([
   [path.join(agent,'CLAUDE.md'),'Synthetic boot preference'],
   [path.join(agent,'fullstack-agent','fullstack-agent.md'),'Installer marker'],
   [path.join(agent,'fullstack-agent','CLAUDE.md'),'Installer defaults'],
   [path.join(agent,'ai-memory-vault','templates','CLAUDE.md'),'Example only'],
   [path.join(library,'.obsidian','plugin.md'),'Plugin data'],
   [path.join(library,'VAULT-INDEX.md'),'Synthetic profile and conventions'],
   [path.join(library,'01 - Daily Notes','day.md'),'Unrelated private journal'],
   [path.join(library,'Alpha','Decision.md'),'Project fact [[Design]]'],
   [path.join(library,'Alpha','diagram.png'),'Attachment'],
   [path.join(library,'Beta','Decision.md'),'Other project'],
   [path.join(project,'CLAUDE.md'),'Repository policy'],
   [pointer,'Synthetic reference only']
 ]);
 for(const [file,text] of files){
   fs.mkdirSync(path.dirname(file),{recursive:true});
   fs.writeFileSync(file,text);
 }
 const discover=root=>run('migrate','--root',root);
 const preview=root=>run('migrate','--source',root);
 assert.match(discover(agent),/Possible Fullstack Agent home/);
 assert.match(discover(library),/Vault marker/);
 const broad=preview(agent);
 assert.match(broad,/Fullstack Agent installer excluded/);
 assert.match(broad,/ai-memory-vault.*templates.*CLAUDE\.md/);
 const boot=preview(path.join(agent,'CLAUDE.md'));
 assert.match(boot,/instruction "CLAUDE.md"/);
 assert.doesNotMatch(boot,/templates|Synthetic boot/);
 assert.match(preview(pointer),/instruction "MEMORY.md"/);
 assert.match(preview(path.join(library,'VAULT-INDEX.md')),/note "VAULT-INDEX.md"/);
 const selected=preview(path.join(library,'Alpha'));
 assert.match(selected,/note "Decision.md"[\s\S]*Project: demo Files: 1/);
 assert.doesNotMatch(selected,/diagram|Beta|day.md|Project fact/);
 assert.match(preview(path.join(project,'CLAUDE.md')),/instruction "CLAUDE.md"/);
 assert.ok(!fs.existsSync(path.join(vault,'Imports')));
 for(const [file,text] of files)assert.equal(fs.readFileSync(file,'utf8'),text);
});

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
