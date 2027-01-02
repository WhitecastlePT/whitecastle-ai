#!/usr/bin/env node
import {inside, checkProject} from './projects.js';
import {configure, interactive, languageTag, validateProfile} from './setup.js';
import {report,disableColor} from './diagnostics.js';
import {checkVersions} from './versions.js';
import {checkUpdate} from './updates.js';
import {checkToolUpdates} from './tool-updates.js';
import {upgrade} from './upgrade.js';
import {preferences} from './preferences.js';
import {isDeepStrictEqual} from 'node:util';
import {providerCommand, execute, antigravityAccount} from './providers.js';
import {buildContext} from './context.js';
import {referenceCommand,documentOption,selectDocuments} from './documents.js';
import {brief, dashboard, sessionCommand, vaultCommand} from './workspace.js';
import {install, previewProfile} from './install.js';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {safe,dir,withLock,read,json,save,writeNote} from './storage.js';
import {fileURLToPath} from 'node:url';
import {vaultOperation} from './vault-core.js';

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
wcai                                     Open the dashboard and local conversation
wcai setup | configure                   Choose preferences (supports --non-interactive)
  --profile minimal|developer|researcher|full|custom
  --name NAME --language TAG --integrations ID,ID|none
wcai providers | provider list           List provider IDs
wcai provider detect | status            Check CLI presence or preference
  --json                                 Inspect list, detect or status as JSON
wcai provider use <id>                   Save a local preference
wcai switch ID                           Set the preferred provider
wcai antigravity login|status|usage      Open native Google CLI account actions
wcai ollama list | use NAME              List or select installed local models
wcai ollama pull model:tag               Approve a missing local model download
  --model NAME                           Choose an Ollama or compatible API model
wcai chat [--provider ID]                Start a native interactive session
wcai ask [--provider ID] [--] question   Send one question
  --share-context | --no-context         Approve once or omit local context
  --ref ID | --attach FILE               Review selected passages before sharing
  --topic "terms"                        Rank passages for chat
wcai reference add ID FILE               Pin a project Markdown or text file
wcai reference list | remove ID          Inspect or revoke a saved reference
wcai context [preview|explain] [query]   Preview background or explain ranking
wcai dashboard [--no-color] [--ascii]    Show local project and provider status
wcai install [missing|tool] [--dry-run]  Plan or approve installation
wcai install --profile --dry-run         Preview saved integrations only
wcai install --profile --check-sources   Review and check package metadata
wcai install --profile --apply           Review and approve the profile plan
wcai update --check                      Compare WCAI with the latest stable release
wcai update --check <tool|--profile>     Check installed packages without upgrading
wcai update --preview [tool|--profile]   Review source, impact and recovery
wcai update --apply TARGET TGZ SHA256    Upgrade wcai or codex via global npm
wcai update --recover wcai TGZ SHA256    Restore an interrupted global npm update
wcai preferences export FILE FIELDS      Choose language, integrations or both
wcai preferences import FILE             Preview and approve portable preferences
wcai setup "Name"                        Set your local display name
wcai language <en|pt-PT|...>             Set the assistant response language
wcai init [short-name]                   Register this folder and create a vault
wcai projects | status | doctor          Inspect local state
wcai brief [project] [--git]             Review handoffs, tasks and Git status
wcai plugin preview|run ID               Load a local plugin, add --topic for recall
wcai workflow preview|run steps          Order local brief, git and recall steps
  --topic "terms"                        Required after steps when using recall
  --tool git_status                      Preview local MCP access before --task
  --task "request"                       Use agent roles instead of local steps
wcai recall [--all|--project ID] topic   Find related decisions, tasks and sessions
wcai doctor --versions [tool]            Check profile or tool versions
  --min X.Y.Z                            Compare a named tool to your minimum
wcai session "summary"                   Save a handoff
wcai session save "summary"              Save a reviewed handoff
wcai session draft --git                 Preview a local handoff for review
wcai session list | show [filename]      Inspect project handoffs
wcai session resume [short-name]         Read the latest session
wcai resume [short-name]                 Read the latest session
wcai vault [short-name]                  Print the vault path
wcai vault path|status|open [id]         Inspect or open a project vault
wcai memory add "text"                   Save a project note
wcai memory global "text"                Save a personal note
wcai memory search "text" [--all]        Search local notes
wcai index rebuild [--imports]           Rebuild this project's SQLite index
wcai index search [--imports] "terms"    Find current project passages
wcai index export [--imports] "terms"    Print matching passages as Markdown
wcai agents | skills | stack             Inspect catalogs or detect technologies
wcai migrate [--help]                    Discover and review local AI workspaces
wcai migrate --vaults PATH               Preview Obsidian vaults for this project
wcai migrate --topics [topic]            Review topics from imported vaults
wcai legacy plan demo                    Preview vault files`;
function fail(msg){throw Error(msg)}
function text(parts){
 const value=parts.join(' ').trim();
 if(!value||value.length>8000||/[\x00-\x1f\x7f-\x9f]/.test(value))fail('Enter a single line of up to 8000 characters.');
 return value;
}
function valid(id){
 if(!id||!/^[a-z][a-z0-9-]{0,39}$/.test(id)||/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(id))fail('Invalid name. Example: demo-1');
 return id;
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
function note(folder,body){console.log(writeNote(folder,body))}
function notes(folder){
 if(!safe(folder)?.isDirectory())return [];
 return fs.readdirSync(folder).filter(n=>n.endsWith('.md')).sort().reverse().map(n=>path.join(folder,n));
}
async function main(){
 if(['-h','--help','help'].includes(requested))return console.log(help);
 if(['--version','-v'].includes(requested))return console.log(version);
 if(requested==='update'){
   const [mode,target]=args;
   if(mode==='--apply'||mode==='--recover'){
     if(inside(packageDir,home))fail('Keep the private home outside this repository.');
     return upgrade(args,state);
   }
   if(!['--check','--preview'].includes(mode)||args.length>2)
     fail('Use wcai update --check|--preview [tool|--profile]');
   if(args.length===1)return checkUpdate(mode,version);
   if(target!=='--profile')return checkToolUpdates(mode,target);
 }
 if(inside(packageDir,home))fail('Keep the private home outside this repository.');
 if(requested==='legacy')return console.log(vaultOperation(args));
 safe(state);safe(vaults);
 const profile=path.join(state,'profile.json');
 const command=requested??(interactive()?(safe(profile)?'dashboard':'setup'):'status');
 const original=json(profile,undefined);
 let person=validateProfile(original===undefined?{name:defaultName(),language:'en'}:
   {language:'en',...original});
 if(command==='update')return checkToolUpdates(args[0],'--profile',person.integrations);
 function persist(value){
   withLock(state,'profile',()=>{
     if(JSON.stringify(json(profile,undefined))!==JSON.stringify(original))
       fail('Profile changed during setup. Retry with the latest settings.');
     validateProfile(value);
     if(!isDeepStrictEqual(original,value))save(profile,value);
   });
 }
 if(command==='antigravity')return antigravityAccount(args);
 if(command==='ollama')return (await import('./ollama.js')).ollamaCommand(args,person,persist);
 if(command==='provider'||command==='providers')return providerCommand(args,person,persist);
 if(command==='switch')return providerCommand(['use',...args],person,persist);
 if(command==='doctor'&&args[0]==='--versions')
   return checkVersions(args.slice(1),person.integrations,engines.node);
 if(command==='install')return install(args,person);
 if(command==='preferences')return preferences(args,person,persist,packageDir);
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
 let current=projects.filter(p=>inside(p.root,cwd)||inside(vault(p.id),cwd)).sort((a,b)=>b.root.length-a.root.length)[0];
 function pick(id){
   const p=id?projects.find(x=>x.id===id):current;
   if(!p)fail('Unknown project. Run wcai projects or wcai init in a project folder.');
   if(!safe(vault(p.id))?.isDirectory())fail('Missing vault.');
   return p;
 }
 const folder=(root,name,old)=>path.join(root,safe(path.join(root,old))?old:name);
 const sessions=p=>folder(vault(p.id),'Sessions','Sessoes');
 async function findTopic(args){
   const {recall}=await import('./recall.js');
   return recall(args,{projects,pick,scope:p=>{
     const root=vault(p.id);
     if(!safe(root)?.isDirectory())fail('Missing vault.');
     return {root,files:notes(folder(root,'Notes','Notas')),history:notes(sessions(p))};
   }});
 }
 if(command==='recall')return findTopic(args);
 if(command==='index'){
   const project=pick(),root=vault(project.id);
   const {projectIndex}=await import('./project-index.js');
   return projectIndex(args,{state,id:project.id,root,notes,
     folders:[root,folder(root,'Notes','Notas'),sessions(project)]});
 }
 if(command==='migrate'){
   const {migrate}=await import('./migrate.js');
   return migrate(args,{home,state,vaults,inside,safe,pick,vault,language:person.language});
 }
 if(command==='language'){
   if(args.length!==1)fail('Expected one language tag.');
   const language=languageTag(args[0]);
   persist({...person,language});
   return console.log('Response language for new vaults: '+language);
 }
 const last=p=>notes(sessions(p))[0];
 function showBrief(args){
   const git=args.includes('--git');
   const ids=args.filter(arg=>arg!=='--git');
   if(ids.length>1 || args.length!==ids.length+Number(git))fail('Use wcai brief [project] [--git]');
   const selected=ids.length?[pick(valid(ids[0]))]:projects;
   return brief(selected,p=>{
     const root=vault(pick(p.id).id);
     return {latest:last(p),files:notes(folder(root,'Notes','Notas'))};
   },{git,language:person.language});
 }
 if(command==='brief')return showBrief(args);
 if(command==='workflow'||command==='plugin'){
   const {workflow,plugin}=await import('./workflow.js');
   if(command==='plugin')return plugin(args,state,{project:pick(),showBrief,findTopic});
   return workflow(args,{project:pick(),showBrief,findTopic,person,
     agents:json(path.join(packageDir,'catalog.json')).agents});
 }
 function workspace(forDashboard=false){
   const project=forDashboard?current:current&&pick();
   const root=project&&vault(project.id);
   const ready=root&&safe(root)?.isDirectory();
   const history=ready?notes(sessions(project)):[];
   return {version,person,project,root,ready,stack:dir=>stack(dir,projects),safe,read,catalog:json(path.join(packageDir,'catalog.json')),
     latest:history[0],sessionCount:history.length,memory:ready?notes(folder(root,'Notes','Notas')):[]};
 }
 const documentScope=()=>({project:pick(),state,registry});
 if(command==='dashboard'||command==='setup'){
   if(command==='dashboard'&&args.some(arg=>arg!=='--ascii'))fail('Use wcai dashboard [--no-color] [--ascii]');
   dashboard({...workspace(true),globalCount:notes(personal).length,ascii:args.includes('--ascii')});
   if(requested || command==='setup' || !process.stderr.isTTY)return;
   const {conversation}=await import('./conversation.js');
   const start=await conversation({projects,current,person,pick,showBrief,findTopic});
   if(!start)return;
   if(start.project){
     const p=pick(start.project.id);
     if(!path.isAbsolute(p.root)||!safe(p.root)?.isDirectory())fail('Project source unavailable.');
     process.chdir(p.root);
     current=p;
   }else if(current)fail('Select a project before starting chat from this directory.');
   return execute('chat',[],person,snapshot);
 }
 if(command==='reference')return referenceCommand(args,documentScope());
 function snapshot(query,items=[]){
   const documents=items.length?selectDocuments(documentScope(),items,query):[];
   return buildContext(workspace(),query,documents);
 }
 if(command==='context'){
   const [action='preview',...query]=args;
   if(!['preview','explain'].includes(action))fail('Use wcai context preview | explain [query]');
   const items=[];
   while(documentOption(query,0,items))query.splice(0,2);
   const result=snapshot(query.join(' '),items);
   if(action==='preview'&&items.length)console.error(result.labels.join('\n'));
   return console.log(result[action]);
 }
 if(command==='chat'||command==='ask'){
   return execute(command,args,person,snapshot);
 }
 if(command==='init'){
   const id=valid(args[0]??path.basename(cwd).toLowerCase());
   if(args.length>1)fail('Expected one project name.');
   checkProject(cwd,{home,state,vaults,packageDir});
   vaultOperation(['init',id,person.language],{registry,cwd});
   return console.log('Registered project: '+id+'\nVault: '+vault(id));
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
     pick(p.id);console.log(p.id+' · '+vaultOperation(['doctor',p.id]));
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
 const choices=['setup','configure','providers','provider','switch','chat','ask','context','dashboard','brief','recall','workflow','plugin',
   'install','update','preferences','language','init','projects','status','doctor','session','resume','vault','memory','index','reference','agents',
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
