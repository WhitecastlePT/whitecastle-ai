import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {testEnv} from './fixtures.js';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const home=fs.mkdtempSync(path.join(os.tmpdir(),'wc test '));
const vault=path.join(home,'WhitecastleWorkspaces','demo');
function run(...args){
 const r=spawnSync(process.execPath,['vault.js',...args],{env:testEnv(home),encoding:'utf8'});
 assert.equal(r.error,undefined);
 return r.status;
}
test('isolation and lifecycle',async t=>{
 t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
 await t.test('dry run',()=>{assert.equal(run('plan','demo'),0);assert.ok(!fs.existsSync(vault))});
 await t.test('invalid names',()=>{for(const n of ['../foo','con','abc/def','X','nul','lpt1'])assert.equal(run('init',n),1)});
 await t.test('initialization',()=>{assert.equal(run('init','demo'),0);assert.equal(run('doctor','demo'),0);assert.equal(fs.readdirSync(path.join(vault,'.claude','agents')).length,5);assert.equal(fs.readdirSync(path.join(vault,'.claude','skills')).length,5)});
 await t.test('preserve notes',()=>{const p=path.join(vault,'Project.md');fs.writeFileSync(p,'café');assert.equal(run('init','demo'),1);assert.equal(fs.readFileSync(p,'utf8'),'café')});
 await t.test('two sessions',()=>{for(let i=0;i<2;i++)assert.equal(run('session','demo'),0);assert.equal(fs.readdirSync(path.join(vault,'Sessions')).length,2)});
 await t.test('reject links',()=>{fs.symlinkSync(vault,path.join(home,'WhitecastleWorkspaces','alias'),'junction');assert.equal(run('doctor','alias'),1)});
 await t.test('detect missing file',()=>{fs.unlinkSync(path.join(vault,'Start.md'));assert.equal(run('doctor','demo'),1)});
});
