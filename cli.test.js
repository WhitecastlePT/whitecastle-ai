import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
const base=fs.mkdtempSync(path.join(os.tmpdir(),'whitecastle á '));
const a=path.join(base,'one'), b=path.join(base,'two'), sub=path.join(a,'src');
fs.mkdirSync(sub,{recursive:true});fs.mkdirSync(b);
const cli=path.resolve('cli.js');
function run(cwd,...args){
 const r=spawnSync(process.execPath,[cli,...args],{cwd,encoding:'utf8',env:{...process.env,HOME:base,USERPROFILE:base}});
 assert.equal(r.status,0,r.stderr);
 return r.stdout.trim();
}
test('persistent memory',async t=>{
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}));
 await t.test('global profile',()=>{run(a,'setup','Sample User');assert.match(run(b),/Sample User/)});
 await t.test('registry outside source',()=>{run(a,'init','alfa');run(b,'init','beta');assert.deepEqual(fs.readdirSync(a),['src']);assert.match(run(base,'projects'),/beta/);assert.match(run(base,'doctor'),/alfa/)});
 await t.test('subdirectory and vault context',()=>{assert.match(run(sub),/alfa/);assert.match(run(run(a,'vault')),/alfa/)});
 await t.test('stack detection',()=>{fs.writeFileSync(path.join(sub,'pom.xml'),'');fs.writeFileSync(path.join(a,'data.sql'),'');assert.match(run(sub,'stack'),/Java\/Maven, SQL/)});
 await t.test('resume by name',()=>{run(sub,'session','validate CSV');assert.match(run(base,'resume','alfa'),/validate CSV/);assert.doesNotMatch(run(b,'resume'),/validate CSV/)});
 await t.test('scoped search',()=>{run(a,'memory','add','sample private');run(base,'memory','global','sample public');assert.match(run(b,'memory','search','sample'),/public/);assert.doesNotMatch(run(b,'memory','search','sample'),/private/);assert.match(run(base,'memory','search','sample','--all'),/private/)});
 await t.test('nested project',()=>{run(sub,'init','child');assert.match(run(sub),/child/);assert.doesNotMatch(run(sub,'resume'),/validate CSV/)});
});

test('local language persists across directories and drives new vaults', t=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'language-'));
 t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
 function invoke(...args){
   const r=spawnSync(process.execPath,[cli,...args],{cwd:home,env:{...process.env,HOME:home,USERPROFILE:home},encoding:'utf8'});
   assert.equal(r.status,0,r.stderr);
   return r.stdout;
 }
 assert.match(invoke(),/· en ·/);
 invoke('language','pt-PT');
 invoke('setup','Sample');
 fs.mkdirSync(path.join(home,'app'));
 const r=spawnSync(process.execPath,[cli,'init','demo'],{cwd:path.join(home,'app'),env:{...process.env,HOME:home,USERPROFILE:home}});
 assert.equal(r.status,0);
 for(const file of ['AGENTS.md','CLAUDE.md','.claude/agents/architect.md']){
   assert.match(fs.readFileSync(path.join(home,'WhitecastleWorkspaces','demo',file),'utf8'),/Respond in pt-PT/);
 }
});
