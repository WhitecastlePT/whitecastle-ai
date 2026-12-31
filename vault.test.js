import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const home=fs.mkdtempSync(path.join(os.tmpdir(),'wc test '));
const vault=path.join(home,'WhitecastleWorkspaces','demo');
function run(...args){
 const r=spawnSync(process.execPath,['vault.js',...args],{env:{...process.env,HOME:home,USERPROFILE:home},encoding:'utf8'});
 assert.equal(r.error,undefined);
 return r.status;
}
test('isolamento e ciclo de vida',async t=>{
 t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
 await t.test('simulação sem escrita',()=>{assert.equal(run('plan','demo'),0);assert.ok(!fs.existsSync(vault))});
 await t.test('nomes inválidos',()=>{for(const n of ['../foo','con','abc/def','X','nul','lpt1'])assert.equal(run('init',n),1)});
 await t.test('inicialização',()=>{assert.equal(run('init','demo'),0);assert.equal(run('doctor','demo'),0);assert.equal(fs.readdirSync(path.join(vault,'.claude','agents')).length,5);assert.equal(fs.readdirSync(path.join(vault,'.claude','skills')).length,5)});
 await t.test('preserva notas',()=>{const p=path.join(vault,'Projeto.md');fs.writeFileSync(p,'ação');assert.equal(run('init','demo'),1);assert.equal(fs.readFileSync(p,'utf8'),'ação')});
 await t.test('duas sessões',()=>{for(let i=0;i<2;i++)assert.equal(run('session','demo'),0);assert.equal(fs.readdirSync(path.join(vault,'Sessoes')).length,2)});
 await t.test('recusa ligação',()=>{fs.symlinkSync(vault,path.join(home,'WhitecastleWorkspaces','alias'),'junction');assert.equal(run('doctor','alias'),1)});
 await t.test('deteta ficheiro em falta',()=>{fs.unlinkSync(path.join(vault,'Inicio.md'));assert.equal(run('doctor','demo'),1)});
});
