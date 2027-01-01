#!/usr/bin/env node
import {migrate} from './migrate.js';
import {inside, checkProject} from './projects.js';
import {configure, interactive, languageTag, validateProfile} from './setup.js';
import {report,disableColor} from './diagnostics.js';
import {checkVersions} from './versions.js';
import {isDeepStrictEqual} from 'node:util';
import {providerCommand, execute} from './providers.js';
import {buildContext} from './context.js';
import {dashboard, sessionCommand, vaultCommand} from './workspace.js';
import {install, previewProfile} from './install.js';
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
const argv=process.argv.slice(2);
if(argv[0]==='--no-color' || (['dashboard','providers','provider','doctor','vault','install'].includes(argv[0]) &&
    argv.includes('--no-color')&&(!argv.includes('--')||argv.indexOf('--no-color')<argv.indexOf('--')))){
 argv.splice(argv.indexOf('--no-color'),1);
 disableColor();
}
const [requested, ...args]=argv;
const {version,engines}=JSON.parse(fs.readFileSync(path.join(packageDir,'package.json'),'utf8'));
const help=`Whitecastle AI ${version}
wcai setup | configure                   Choose preferences (supports --non-interactive)
  --profile minimal|developer|researcher|full|custom
  --name NAME --language TAG --integrations ID,ID|none
wcai providers | provider list           List provider IDs
wcai provider detect | status            Check CLI presence or preference
wcai provider use <id>                   Save a local preference
wcai switch codex|claude                 Set the preferred provider
wcai chat [--provider ID]                Start a native interactive session
wcai ask [--provider ID] [--] question   Send one question
  --share-context | --no-context         Approve once or omit local context
wcai context [preview|explain] [query]   Preview background or explain ranking
wcai dashboard [--no-color] [--ascii]    Show local project and provider status
wcai install [missing|tool] [--dry-run]  Plan or approve installation
wcai install --profile --dry-run         Preview saved integrations only
wcai install --profile --check-sources   Review and check package metadata
wcai install --profile --apply           Review and approve the profile plan
wcai setup "Name"                        Set your local display name
wcai language <en|pt-PT|...>             Set the assistant response language
wcai init [short-name]                   Register this folder and create a vault
wcai projects | status | doctor          Inspect local state
wcai doctor --versions [tool]            Check profile or tool versions
  --min X.Y.Z                            Compare a named tool to your minimum
wcai session "summary"                   Save a handoff
wcai session save "summary"              Save a reviewed handoff
wcai session list | show [filename]      Inspect project handoffs
wcai session resume [short-name]         Read the latest session
wcai resume [short-name]                 Read the latest session
wcai vault [short-name]                  Print the vault path
wcai vault path|status|open [id]         Inspect or open a project vault
wcai memory add "text"                   Save a project note
wcai memory global "text"                Save a personal note
wcai memory search "text" [--all]        Search local notes
wcai agents | skills | stack             Inspect catalogs or detect technologies
wcai migrate [--help]                    Discover and review local AI workspaces
wcai legacy plan demo                    Preview vault files`;
function fail(msg){throw Error(msg)}
function safe(p){
 let st;
 try{st=fs.lstatSync(p)}catch(e){if(e.code==='ENOENT')return null;throw e}
 if(st.isSymbolicLink()||path.relative(p,fs.realpathSync(p))!=='')fail('Link refused: '+p);
 return st;
}
function dir(p){
 if(!safe(p)){
   try{fs.mkdirSync(p,{mode:0o700})}catch(e){if(e.code!=='EEXIST')throw e}
 }
 if(!safe(p).isDirectory())fail('Invalid directory');
}
function withLock(name,write){
 dir(state);
 const lock=path.join(state,name+'.lock');
 try{fs.mkdirSync(lock,{mode:0o700})}catch(e){
   if(e.code!=='EEXIST')throw e;
   fail('State locked by '+name+'.lock. Check for an active writer before retrying. '+
     'Back up private state before moving a confirmed stale lock aside. See docs/SECURITY.md.');
 }
 try{return write()}finally{fs.rmdirSync(lock)}
}
function read(p){
 const st=safe(p);
 if(!st?.isFile()||st.size>1024*1024)fail('Missing or oversized file: '+p);
 return fs.readFileSync(p,'utf8');
}
function json(p,fallback){
 if(!safe(p))return fallback;
 const data=read(p);
 try{return JSON.parse(data)}catch{fail('Invalid JSON in '+path.basename(p)+'. Check the file before retrying.')}
}
function save(p,value){
 safe(p);
 const data=JSON.stringify(value,null,2)+'\n';
 if(Buffer.byteLength(data)>1024*1024)fail('Configuration exceeds the 1 MiB read limit.');
 const tmp=p+'.'+randomUUID();
 const fd=fs.openSync(tmp,'wx',0o600);
 try{
   try{fs.writeFileSync(fd,data)}finally{fs.closeSync(fd)}
   fs.renameSync(tmp,p);
 }catch(error){fs.rmSync(tmp,{force:true});throw error}
}
function text(parts){
 const value=parts.join(' ').trim();
 if(!value||value.length>8000||/[\x00-\x1f\x7f-\x9f]/.test(value))fail('Enter a single line of up to 8000 characters.');
 return value;
}
function valid(id){
 if(!id||!/^[a-z][a-z0-9-]{0,39}$/.test(id)||/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(id))fail('Invalid name. Example: demo-1');
 return id;
}
function legacy(...argv){
 const result=spawnSync(process.execPath,[path.join(packageDir,'vault.js'),...argv],{encoding:'utf8'});
 if(result.status!==0)fail(result.stderr||'Vault command failed');
 return result.stdout.trim();
}
function stack(root,projects=[]){
 const rules={...json(path.join(packageDir,'stack.json')),...json(path.join(state,'stack.json'),{})};
 const found=new Set();
 const queue=[[root,0]];
 const ignore=new Set(['node_modules','target','dist','build','vendor','bin','obj','out','venv','__pycache__']);
 let budget=2500;
 while(queue.length&&budget>0){
   const [folder,depth]=queue.shift();
   if(depth&&projects.some(p=>path.relative(folder,p.root)===''))continue;
   if(!safe(folder)?.isDirectory())continue;
   for(const f of fs.readdirSync(folder,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
     if(--budget<0)break;
     const key=f.name.toLowerCase();
     if(key.startsWith('.')||f.isSymbolicLink())continue;
     if(f.isDirectory()&&depth<3&&!ignore.has(key))queue.push([path.join(folder,f.name),depth+1]);
     if(f.isFile())for(const k of [key,path.extname(key)])if(Object.hasOwn(rules,k))found.add(rules[k]);
   }
 }
 return [...found].sort().join(', ')||'No known technology markers';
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
async function main(){
 if(['-h','--help','help'].includes(requested))return console.log(help);
 if(['--version','-v'].includes(requested))return console.log(version);
 if(inside(packageDir,home))fail('Keep the private home outside this repository.');
 if(requested==='legacy')return console.log(legacy(...args));
 safe(state);safe(vaults);
 const profile=path.join(state,'profile.json');
 const command=requested??(interactive()?(safe(profile)?'dashboard':'setup'):'status');
 const original=json(profile,undefined);
 let person=validateProfile(original===undefined?{name:defaultName(),language:'en'}:
   {language:'en',...original});
 function persist(value){
   withLock('profile',()=>{
     if(JSON.stringify(json(profile,undefined))!==JSON.stringify(original))
       fail('Profile changed during setup. Retry with the latest settings.');
     validateProfile(value);
     if(!isDeepStrictEqual(original,value))save(profile,value);
   });
 }
 if(command==='provider'||command==='providers')return providerCommand(args,person,persist);
 if(command==='switch')return providerCommand(['use',...args],person,persist);
 if(command==='doctor'&&args[0]==='--versions')
   return checkVersions(args.slice(1),person.integrations,engines.node);
 if(command==='install')return install(args,person);
 if(command==='configure'||command==='setup'){
   if(command==='setup'&&args.length&&!args[0].startsWith('--')){
     if(args.some(arg=>arg.startsWith('--')))fail('Use --name when combining a display name with setup options.');
     const name=text(args);persist({...person,name});return console.log('Local profile: '+name);
   }
   const next=await configure(args,person,text);
   persist(next);
   console.log('Saved profile:',next.profile,'| Language:',next.language,'| Integrations:',next.integrations.join(', ')||'none');
   if(interactive()&&!args.includes('--non-interactive'))previewProfile(next);
   if(requested)return;
   person=next;
 }
 const registry=path.join(state,'projects.json');
 const projects=json(registry,[]);
 const personal=path.join(state,'Knowledge');
 const vault=id=>path.join(vaults,valid(id));
 const current=projects.filter(p=>inside(p.root,cwd)||inside(vault(p.id),cwd)).sort((a,b)=>b.root.length-a.root.length)[0];
 function pick(id){
   const p=id?projects.find(x=>x.id===id):current;
   if(!p)fail('Unknown project. Run wcai projects or wcai init in a project folder.');
   if(!safe(vault(p.id))?.isDirectory())fail('Missing vault.');
   return p;
 }
 const folder=(root,name,old)=>path.join(root,safe(path.join(root,old))?old:name);
 const sessions=p=>folder(vault(p.id),'Sessions','Sessoes');
 if(command==='migrate')return migrate(args,{home,state,vaults,inside,safe,pick,vault,language:person.language});
 if(command==='language'){
   if(args.length!==1)fail('Expected one language tag.');
   const language=languageTag(args[0]);
   persist({...person,language});
   return console.log('Response language for new vaults: '+language);
 }
 const last=p=>notes(sessions(p))[0];
 function workspace(forDashboard=false){
   const project=forDashboard?current:current&&pick();
   const root=project&&vault(project.id);
   const ready=root&&safe(root)?.isDirectory();
   const history=ready?notes(sessions(project)):[];
   return {version,person,project,root,ready,stack:dir=>stack(dir,projects),safe,read,catalog:json(path.join(packageDir,'catalog.json')),
     latest:history[0],sessionCount:history.length,memory:ready?notes(folder(root,'Notes','Notas')):[]};
 }
 if(command==='dashboard'||command==='setup'){
   if(command==='dashboard'&&args.some(arg=>arg!=='--ascii'))fail('Use wcai dashboard [--no-color] [--ascii]');
   return dashboard({...workspace(true),globalCount:notes(personal).length,ascii:args.includes('--ascii')});
 }
 if(command==='context'){
   const [action='preview',...query]=args;
   if(!['preview','explain'].includes(action))fail('Use wcai context preview | explain [query]');
   return console.log(buildContext(workspace(),query.join(' '))[action]);
 }
 if(command==='chat'||command==='ask'){
   return execute(command,args,person,query=>buildContext(workspace(),query));
 }
 if(command==='init'){
   const id=valid(args[0]??path.basename(cwd).toLowerCase());
   if(args.length>1)fail('Expected one project name.');
   checkProject(cwd,{home,state,vaults,packageDir});
   return withLock('init',()=>{
     const fresh=json(registry,[]);
     if(fresh.some(p=>p.id===id||path.relative(p.root,cwd)===''))fail('Name or directory already registered.');
     legacy('init',id,person.language);
     save(registry,[...fresh,{id,root:cwd}]);
     console.log('Registered project: '+id+'\nVault: '+vault(id));
   });
 }
 if(command==='projects')return console.log(projects.map(p=>p.id+' · '+p.root).join('\n')||'No registered projects.');
 if(['agents','skills'].includes(command)){
   const list=json(path.join(packageDir,'catalog.json'))[command];
   return console.log(Object.entries(list).map(([id,[d]])=>id+' · '+d).join('\n'));
 }
 if(command==='status'){
   console.log('Whitecastle AI · '+person.name+' · '+person.language+' · '+projects.length+' project(s)');
   if(!current)return console.log('Global context. Run wcai projects or wcai resume <name>.');
   const p=pick();console.log(p.id+' · '+p.root+'\nVault: '+vault(p.id));
   const file=last(p);
   if(file)console.log('Latest session: '+path.basename(file));
   return;
 }
 if(command==='vault')return vaultCommand(args,{pick,vault,safe,projects,json});
 if(command==='stack')return console.log(stack(pick().root));
 if(command==='doctor'){
   report();
   console.log('Selected integrations:',person.integrations?.join(', ')||'none');
   for(const p of projects){
     if(!safe(p.root)?.isDirectory())fail('Missing directory: '+p.root);
     pick(p.id);console.log(p.id+' · '+legacy('doctor',p.id));
   }
   return console.log('Local registry OK. Projects: '+projects.length);
 }
 if(command==='session'||command==='resume')
   return sessionCommand(command==='session'?args:['resume',...args],{pick,sessions,note,notes,text,read});
 if(command==='memory'){
   const [mode,...words]=args;
   if(mode==='global'){dir(state);return note(personal,text(words))}
   if(mode==='add')return note(folder(vault(pick().id),'Notes','Notas'),text(words));
   if(mode==='search'){
     const all=words.includes('--all');
     const term=text(words.filter(x=>x!=='--all')).toLowerCase();
     const sources=[['global',notes(personal)]];
     for(const p of all?projects:current?[current]:[]){
       const root=vault(p.id);
       if(!safe(root)?.isDirectory()){
         console.error('Skipping '+p.id+': missing vault.');
         continue;
       }
       const imports=path.join(root,'Imports');
       if(safe(imports)?.isDirectory()){
         for(const batch of fs.readdirSync(imports).filter(n=>/^[a-f0-9]{16}$/.test(n))){
           sources.push([p.id+'/Imports/'+batch,notes(path.join(imports,batch)).filter(n=>path.basename(n)!=='Review.md')]);
         }
       }
       sources.push([p.id,[...notes(sessions(p)),...notes(folder(root,'Notes','Notas')),...notes(root)]]);
     }
     let count=0;
     for(const [label,paths] of sources)for(const f of paths){
       const lines=read(f).split(/\r?\n/);
       for(const [i,line] of lines.entries()){
         const hit=line.toLowerCase().indexOf(term);if(hit<0)continue;
         const snippet=path.basename(f)+':'+(i+1)+' '+line.slice(Math.max(0,hit-60),hit+120);
         console.log('['+label+'] '+snippet.replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,' '));
         if(++count===25)return console.log('Showing the first 25 matches.');
       }
     }
     if(!count)console.log('No matches.');
     return;
   }
 }
 const choices=['setup','configure','providers','provider','switch','chat','ask','context','dashboard',
   'install','language','init','projects','status','doctor','session','resume','vault','memory','agents',
   'skills','stack','migrate','legacy','help'];
 const guess=choices.sort((a,b)=>distance(command,a)-distance(command,b))[0];
 fail('Unknown command or arguments. '+(distance(command,guess)<=3?'Try wcai '+guess+' or ':'Try ')+'wcai --help.');
}
function defaultName(){
 try{return os.userInfo().username}catch{return 'User'}
}
function distance(input,word){
 let row=Array.from({length:word.length+1},(_,i)=>i);
 for(const char of input.slice(0,40)){
   const next=[row[0]+1];
   for(let i=0;i<word.length;i++)next.push(Math.min(next[i]+1,row[i+1]+1,row[i]+Number(char!==word[i])));
   row=next;
 }
 return row.at(-1);
}
try{await main()}catch(e){console.error(e.message);process.exitCode||=1}
