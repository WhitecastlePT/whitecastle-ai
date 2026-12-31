#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';

const home=fs.realpathSync(os.homedir());
const cwd=fs.realpathSync('.');
const state=path.join(home,'.whitecastle-ai');
const vaults=path.join(home,'WhitecastleWorkspaces');
const packageDir=path.dirname(fileURLToPath(import.meta.url));
const [command='status', ...args]=process.argv.slice(2);
const help=`Whitecastle AI 0.2.0 · local
wcai setup "Nome"                   criar ou alterar perfil
wcai init [nome-curto]              registar a pasta atual e criar cofre
wcai projects | status | doctor     consultar estado
wcai session "resumo"               guardar passagem do projeto
wcai resume [nome-curto]            consultar última sessão
wcai vault [nome-curto]             caminho para Obsidian ou Claude
wcai memory add "texto"             nota do projeto atual
wcai memory global "texto"          nota pessoal transversal
wcai memory search "texto" [--all]  procurar nas notas locais
wcai agents | skills | stack        catálogos e tecnologias
wcai legacy plan demo               utilitário de cofres v0.1`;
function fail(msg){throw Error(msg)}
function inside(dir,file){
 const rel=path.relative(dir,file);
 return !rel||(!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep));
}
function safe(p){
 let st;
 try{st=fs.lstatSync(p)}catch(e){if(e.code==='ENOENT')return null;throw e}
 if(st.isSymbolicLink()||path.relative(p,fs.realpathSync(p))!=='')fail('Ligação recusada: '+p);
 return st;
}
function dir(p){
 if(!safe(p))fs.mkdirSync(p,{mode:0o700});
 if(!safe(p).isDirectory())fail('Pasta inválida');
}
function read(p){
 const st=safe(p);
 if(!st?.isFile()||st.size>1024*1024)fail('Ficheiro ausente ou demasiado grande: '+p);
 return fs.readFileSync(p,'utf8');
}
function json(p,fallback){return safe(p)?JSON.parse(read(p)):fallback}
function save(p,value){
 safe(p);
 const tmp=p+'.'+randomUUID();
 fs.writeFileSync(tmp,JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600});
 fs.renameSync(tmp,p);
}
function text(parts){
 const value=parts.join(' ').trim();
 if(!value||value.length>8000||/[\x00-\x1f]/.test(value))fail('Indica texto válido, numa linha, até 8000 caracteres.');
 return value;
}
function valid(id){
 if(!id||!/^[a-z][a-z0-9-]{0,39}$/.test(id)||/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(id))fail('Nome inválido. Exemplo: demo-1');
 return id;
}
function legacy(...argv){
 const result=spawnSync(process.execPath,[path.join(packageDir,'vault.js'),...argv],{encoding:'utf8'});
 if(result.status!==0)fail(result.stderr||'Falha ao criar cofre');
 return result.stdout.trim();
}
function stack(root){
 const rules={...json(path.join(packageDir,'stack.json')),...json(path.join(state,'stack.json'),{})};
 const found=new Set();
 const queue=[[root,0]];
 const ignore=new Set(['node_modules','target','dist','build','vendor','bin','obj','out','venv','__pycache__']);
 let budget=2500;
 while(queue.length&&budget>0){
   const [folder,depth]=queue.shift();
   if(!safe(folder)?.isDirectory())continue;
   for(const f of fs.readdirSync(folder,{withFileTypes:true})){
     if(--budget<0)break;
     const key=f.name.toLowerCase();
     if(key.startsWith('.')||f.isSymbolicLink())continue;
     if(f.isDirectory()&&depth<3&&!ignore.has(key))queue.push([path.join(folder,f.name),depth+1]);
     if(f.isFile())for(const k of [key,path.extname(key)])if(Object.hasOwn(rules,k))found.add(rules[k]);
   }
 }
 return [...found].sort().join(', ')||'sem indicadores conhecidos';
}
function note(folder,body){
 dir(folder);
 const name=new Date().toISOString().replaceAll(':','-')+'-'+randomUUID().slice(0,8)+'.md';
 const p=path.join(folder,name);
 fs.writeFileSync(p,body+'\n',{flag:'wx',mode:0o600});
 console.log(p);
}
function notes(folder){
 if(!safe(folder)?.isDirectory())return [];
 return fs.readdirSync(folder).filter(n=>n.endsWith('.md')).sort().reverse().map(n=>path.join(folder,n));
}
function main(){
 if(['-h','--help','help'].includes(command))return console.log(help);
 if(['--version','-v'].includes(command))return console.log('0.2.0');
 if(command==='legacy')return console.log(legacy(...args));
 safe(state);safe(vaults);
 const profile=path.join(state,'profile.json');
 const person=json(profile,{name:os.userInfo().username,language:'pt-PT'});
 const registry=path.join(state,'projects.json');
 const projects=json(registry,[]);
 const personal=path.join(state,'Knowledge');
 const vault=id=>path.join(vaults,valid(id));
 const current=projects.filter(p=>inside(p.root,cwd)||inside(vault(p.id),cwd)).sort((a,b)=>b.root.length-a.root.length)[0];
 function pick(id){
   const p=id?projects.find(x=>x.id===id):current;
   if(!p)fail('Projeto desconhecido. Usa wcai projects ou wcai init numa pasta de projeto.');
   if(!safe(vault(p.id))?.isDirectory())fail('Cofre ausente.');
   return p;
 }
 const sessions=p=>path.join(vault(p.id),'Sessoes');
 const last=p=>notes(sessions(p))[0];
 if(command==='setup'){
   const name=text(args);dir(state);save(profile,{...person,name});return console.log('Perfil local: '+name);
 }
 if(command==='init'){
   const id=valid(args[0]??path.basename(cwd).toLowerCase());
   if(args.length>1||cwd===home||cwd===path.parse(cwd).root||[state,vaults,packageDir].some(d=>inside(d,cwd)||inside(cwd,d)))fail('Escolhe uma pasta de projeto independente.');
   dir(state);
   const lock=path.join(state,'init.lock');
   fs.mkdirSync(lock);
   try{
     const fresh=json(registry,[]);
     if(fresh.some(p=>p.id===id||path.relative(p.root,cwd)===''))fail('Nome ou pasta já registados.');
     legacy('init',id);
     save(registry,[...fresh,{id,root:cwd}]);
     console.log('Projeto registado: '+id+'\nCofre: '+vault(id));
   }finally{fs.rmdirSync(lock)}
   return;
 }
 if(command==='projects')return console.log(projects.map(p=>p.id+' · '+p.root).join('\n')||'Sem projetos.');
 if(['agents','skills'].includes(command)){
   const list=json(path.join(packageDir,'catalog.json'))[command];
   return console.log(Object.entries(list).map(([id,[d]])=>id+' · '+d).join('\n'));
 }
 if(command==='status'){
   console.log('Whitecastle AI · '+person.name+' · '+person.language+' · '+projects.length+' projeto(s)');
   if(!current)return console.log('Contexto global. Usa wcai projects ou wcai resume <nome>.');
   const p=pick();console.log(p.id+' · '+p.root+'\nCofre: '+vault(p.id));
   const file=last(p);
   if(file)console.log('Última sessão: '+path.basename(file));
   return;
 }
 if(command==='vault')return console.log(vault(pick(args[0]).id));
 if(command==='stack')return console.log(stack(pick().root));
 if(command==='doctor'){
   for(const p of projects){
     if(!safe(p.root)?.isDirectory())fail('Pasta ausente: '+p.root);
     pick(p.id);console.log(p.id+' · '+legacy('doctor',p.id));
   }
   return console.log('Registo local válido. Projetos: '+projects.length);
 }
 if(command==='session')return note(sessions(pick()),'# Passagem · [[Projeto]]\n\n'+text(args));
 if(command==='resume'){
   const p=pick(args[0]), file=last(p);
   return console.log(file?file+'\n'+read(file):'Sem sessões guardadas.');
 }
 if(command==='memory'){
   const [mode,...words]=args;
   if(mode==='global'){dir(state);return note(personal,text(words))}
   if(mode==='add')return note(path.join(vault(pick().id),'Notas'),text(words));
   if(mode==='search'){
     const all=words.includes('--all');
     const term=text(words.filter(x=>x!=='--all')).toLowerCase();
     const sources=[['global',notes(personal)]];
     for(const p of all?projects:current?[current]:[]){
       const root=vault(pick(p.id).id);
       sources.push([p.id,[...notes(sessions(p)),...notes(path.join(root,'Notas')),...notes(root)]]);
     }
     let count=0;
     for(const [label,paths] of sources)for(const f of paths){
       const lines=read(f).split(/\r?\n/);
       for(const [i,line] of lines.entries()){
         const hit=line.toLowerCase().indexOf(term);if(hit<0)continue;
         console.log('['+label+'] '+path.basename(f)+':'+(i+1)+' '+line.slice(Math.max(0,hit-60),hit+120).replace(/[\x00-\x1f]/g,' '));
         if(++count===25)return console.log('Limite de 25 resultados.');
       }
     }
     if(!count)console.log('Sem resultados.');
     return;
   }
 }
 fail(help);
}
try{main()}catch(e){console.error(e.message);process.exitCode=1}
