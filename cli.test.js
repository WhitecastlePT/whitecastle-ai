import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {testEnv} from './fixtures.js';
import {brief,gitSummary} from './workspace.js';
const base=fs.mkdtempSync(path.join(os.tmpdir(),'whitecastle á '));
const a=path.join(base,'one'), b=path.join(base,'two'), sub=path.join(a,'src');
fs.mkdirSync(sub,{recursive:true});fs.mkdirSync(b);
const cli=path.resolve('cli.js');
function run(cwd,...args){
 const r=spawnSync(process.execPath,[cli,...args],{cwd,encoding:'utf8',env:testEnv(base)});
 assert.equal(r.status,0,r.stderr);
 return r.stdout.trim();
}
test('daily review dates source edits, balances categories and marks incomplete scans',t=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'wcai-dates-'));
 t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
 const root=path.join(home,'Notes');
 fs.mkdirSync(root);
 const files=[];
 const now=new Date(2026,0,1,9,30);
 function add(name,body,date){
   const file=path.join(root,name+'.md');
   fs.writeFileSync(file,body);
   fs.utimesSync(file,date,date);
   files.push(file);
 }
 add('old','Decision: outside window\n- [ ] Old task',new Date(2025,11,30,23,59));
 add('boundary','Decisão: earlier decision',new Date(2025,11,31));
 add('next','Decision: future',new Date(2026,0,1,9,31));
 add('today','- [x] closed\nDecision: recent edit',now);
 const output=[];
 t.mock.method(console,'log',line=>output.push(line));
 const report=()=>{
   output.length=0;
   brief([{id:'demo'}],()=>({files}),{now});
   return output.join('\n');
 };
 const first=report();
 assert.match(first,/demo\/Notes\/old.md:2 .*2025-12-30 23:59 .*Old task/);
 assert.match(first,/recent edit[\s\S]*boundary.md:1 .*2025-12-31 00:00 .*earlier decision/);
 assert.doesNotMatch(first,/outside window|future|closed/);
 add('many','- [ ] Pending\n'.repeat(12),now);
 const busy=report();
 assert.equal(busy.match(/Pending/g).length,8);
 assert.match(busy,/Open tasks \(13\)[\s\S]*Additional matches: 5[\s\S]*Decisions found \(2\)/);
 files.length=0;
 assert.match(report(),/No matches in scanned notes/);
 files.push(...Array(201).fill(path.join(root,'unavailable.md')));
 assert.match(report(),/Partial brief .*Files skipped: 201/);
});

test('persistent memory',async t=>{
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}));
 await t.test('global profile',()=>{run(a,'setup','Sample User');assert.match(run(b),/Sample User/)});
 await t.test('help describes each command in the same column',()=>{
   const commands=run(base,'--help').split(/\r?\n/).filter(line=>line.startsWith('wcai '));
   assert.ok(commands.some(line=>line.startsWith('wcai install --profile --dry-run ')));
   assert.ok(commands.some(line=>line.startsWith('wcai context ')));
   for(const line of commands)assert.match(line,/^.{39}  \S/,line);
 });
 await t.test('doctor uses only fixture launch paths',()=>{
   assert.match(run(base,'doctor'),/codex not detected/);
   const {PATH}=testEnv(base);
   fs.mkdirSync(PATH);
   fs.writeFileSync(path.join(PATH,process.platform==='win32'?'codex.exe':'codex'),'fixture',{mode:0o700});
   assert.match(run(base,'doctor'),/codex detected \(available\)/);
 });
 await t.test('registry outside source',()=>{run(a,'init','alfa');run(b,'init','beta');assert.deepEqual(fs.readdirSync(a),['src']);assert.match(run(base,'projects'),/beta/);assert.match(run(base,'doctor'),/alfa/)});
 await t.test('subdirectory and vault context',()=>{assert.match(run(sub),/alfa/);assert.match(run(run(a,'vault')),/alfa/)});
 await t.test('stack detection',()=>{fs.writeFileSync(path.join(sub,'pom.xml'),'');fs.writeFileSync(path.join(a,'data.sql'),'');assert.match(run(sub,'stack'),/Java\/Maven, SQL/)});
 await t.test('resume by name',()=>{run(sub,'session','validate CSV');assert.match(run(base,'resume','alfa'),/validate CSV/);assert.doesNotMatch(run(b,'resume'),/validate CSV/)});
 await t.test('scoped search',()=>{run(a,'memory','add','sample private');run(base,'memory','global','sample public');assert.match(run(b,'memory','search','sample'),/public/);assert.doesNotMatch(run(b,'memory','search','sample'),/private/);assert.match(run(base,'memory','search','sample','--all'),/private/)});
 await t.test('explicit local brief across projects',()=>{
   const old=run(a,'memory','add','Decision: outdated');
   fs.utimesSync(old,1,1);
   const task=run(a,'memory','add','- [ ] check CSV');
   fs.utimesSync(task,1,1);
   run(a,'memory','add','- [x] completed');
   run(b,'memory','add','Decision: choose JSON');
   run(b,'memory','add','- [ ] password=hidden');
   run(base,'memory','global','- [ ] global task');
   const result=run(base,'brief');
   assert.match(result,/alfa[\s\S]*validate CSV[\s\S]*check CSV/);
   assert.match(result,/beta[\s\S]*choose JSON/);
   assert.doesNotMatch(result,/outdated|completed|hidden|global task/);
   assert.doesNotMatch(run(a,'brief','beta'),/alfa|CSV/);
   assert.doesNotMatch(run(a,'dashboard'),/check CSV|choose JSON/);
 });
 await t.test('Git brief is explicit and scoped',()=>{
   assert.doesNotMatch(run(base,'brief'),/Git:/);
   assert.match(run(base,'brief','--git','beta'),/Git: no repository at project root/);
   const metadata=path.join(b,'.git');
   fs.mkdirSync(metadata);
   assert.match(run(base,'brief','beta','--git'),/Git: unavailable/);
   const command=[path.join(base,'bin','git')];
   const simulate=(stdout,status=0)=>gitSummary(b,command,(file,args,options)=>{
     assert.equal(file,command[0]);
     assert.equal(options.cwd,b);
     assert.equal(options.shell,false);
     assert.equal(options.env.GIT_OPTIONAL_LOCKS,'0');
     assert.equal(options.env.GIT_ALLOW_PROTOCOL,'');
     assert.ok(args.includes('core.fsmonitor=false'));
     if(args.includes('config'))return {status:0,stdout:'filter.demo.process\0'};
     for(const flag of ['status','--porcelain=v1','-z','--ignore-submodules=all','filter.demo.process=','filter.demo.clean='])
       assert.ok(args.includes(flag));
     return {status,stdout};
   });
   assert.equal(simulate(''),'Git: clean');
   assert.equal(simulate('MM private\0 D another\0?? new\nname\0UU conflict\0'),'Git: staged 1 | unstaged 2 | untracked 1 | conflicts 1');
   assert.equal(simulate('partial'),'Git: unavailable');
   assert.equal(simulate('private',128),'Git: unavailable');
   const check=(body,name,pt=false)=>gitSummary(b,command,(_file,args)=>{
     if(args.includes('log'))return {status:0,stdout:'a'.repeat(40)+' 1700000000\n'};
     if(args.includes('describe'))return {status:0,stdout:'v1.2.3\n'};
     return {status:0,stdout:''};
   },{session:{body,name},pt});
   assert.match(check('commit bbbbbbb','old.md',true),/sem alterações locais[\s\S]*HEAD difere do commit bbbbbbb/);
   assert.match(check('commit aaaaaaa','old.md'),/Git: clean[\s\S]*v1.2.3.*matches HEAD/);
   assert.match(check('commit bbbbbbb','old.md'),/HEAD differs from saved commit bbbbbbb/);
   assert.match(check('Earlier work','2022-01-01T10-00-00.000Z-abcd.md'),/HEAD is newer/);
   assert.match(check('Uncertain','old.md'),/No comparable/);
   const before=run(b,'session','list');
   const draft=spawnSync(process.execPath,[cli,'session','draft','--git'],{cwd:b,env:testEnv(base),encoding:'utf8'});
   assert.equal(draft.status,1);
   assert.match(draft.stderr,/No verified Git HEAD/);
   assert.equal(run(b,'session','list'),before);
   fs.rmdirSync(metadata);
 });
 await t.test('nested project',()=>{run(sub,'init','child');assert.match(run(sub),/child/);assert.doesNotMatch(run(sub,'resume'),/validate CSV/)});
});

test('local language persists across directories and drives new vaults', t=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'language-'));
 t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
 function invoke(...args){
   const r=spawnSync(process.execPath,[cli,...args],{cwd:home,env:testEnv(home),encoding:'utf8'});
   assert.equal(r.status,0,r.stderr);
   return r.stdout;
 }
 assert.match(invoke(),/· en ·/);
 invoke('language','pt-PT');
 invoke('setup','Sample');
 fs.mkdirSync(path.join(home,'app'));
 const r=spawnSync(process.execPath,[cli,'init','demo'],{cwd:path.join(home,'app'),env:testEnv(home)});
 assert.equal(r.status,0);
 for(const file of ['AGENTS.md','CLAUDE.md','.claude/agents/architect.md']){
   assert.match(fs.readFileSync(path.join(home,'WhitecastleWorkspaces','demo',file),'utf8'),/Respond in pt-PT/);
 }
});
