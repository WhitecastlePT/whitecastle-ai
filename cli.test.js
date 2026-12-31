import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
const base=fs.mkdtempSync(path.join(os.tmpdir(),'whitecastle á '));
const a=path.join(base,'um'), b=path.join(base,'dois'), sub=path.join(a,'src');
fs.mkdirSync(sub,{recursive:true});fs.mkdirSync(b);
const cli=path.resolve('cli.js');
function run(cwd,...args){
 const r=spawnSync(process.execPath,[cli,...args],{cwd,encoding:'utf8',env:{...process.env,HOME:base,USERPROFILE:base}});
 assert.equal(r.status,0,r.stderr);
 return r.stdout.trim();
}
test('memória persistente',async t=>{
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}));
 await t.test('perfil transversal',()=>{run(a,'setup','Pessoa Exemplo');assert.match(run(b),/Pessoa Exemplo/)});
 await t.test('registo fora do código',()=>{run(a,'init','alfa');run(b,'init','beta');assert.deepEqual(fs.readdirSync(a),['src']);assert.match(run(base,'projects'),/beta/);assert.match(run(base,'doctor'),/alfa/)});
 await t.test('contexto na subpasta e no cofre',()=>{assert.match(run(sub),/alfa/);assert.match(run(run(a,'vault')),/alfa/)});
 await t.test('deteção poliglota',()=>{fs.writeFileSync(path.join(sub,'pom.xml'),'');fs.writeFileSync(path.join(a,'data.sql'),'');assert.match(run(sub,'stack'),/Java\/Maven, SQL/)});
 await t.test('retomar pelo nome',()=>{run(sub,'session','decisão validar CSV');assert.match(run(base,'resume','alfa'),/validar CSV/);assert.doesNotMatch(run(b,'resume'),/validar CSV/)});
 await t.test('pesquisa seletiva',()=>{run(a,'memory','add','teste reservado');run(base,'memory','global','teste público');assert.match(run(b,'memory','search','teste'),/público/);assert.doesNotMatch(run(b,'memory','search','teste'),/reservado/);assert.match(run(base,'memory','search','teste','--all'),/reservado/)});
 await t.test('projeto aninhado',()=>{run(sub,'init','filho');assert.match(run(sub),/filho/);assert.doesNotMatch(run(sub,'resume'),/validar CSV/)});
});
