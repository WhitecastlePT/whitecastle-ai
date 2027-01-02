import path from 'node:path';
import {eligibleMarkdown} from './project-index.js';
import {safe} from './storage.js';
import {blockedContext} from './redaction.js';

const usage='Use wcai recall [--all | --project ID] "topic"';
const fold=text=>text.normalize('NFD').toLowerCase().replace(/\p{M}/gu,'');
const words=text=>fold(text).match(/[\p{L}\p{N}]+/gu) ?? [];
// Compare simple wiki labels literally, without following a link or resolving aliases.
const labels=text=>text.match(/\[\[[\p{L}\p{N}][\p{L}\p{M}\p{N} _-]{0,63}\]\]/gu) ?? [];
const kinds=['Decision','Open task','Session'];

// Topic labels are text. Never resolve a link, alias or imported path.
export function noteTopics(body,name){
  const topics=new Map();
  const seen=new Set();
  function add(value,line){
    const label=value.trim().replace(/\s+/gu,' ');
    if(label.length<=96 && words(label).length && !seen.has(fold(label))){
      seen.add(fold(label));
      topics.set(label,line);
    }
  }
  const lines=body.split(/\r\n?|\n/);
  let fence,front=lines[0]?.trim()==='---',tags=false;
  for(const [index,line] of lines.entries()){
    const text=line.trim();
    if(front){
      if(!index)continue;
      if(text==='---'||text==='...'){front=false;continue;}
      const field=text.match(/^tags?:\s*(.*)$/i);
      if(field)tags=true;
      else if(!/^-\s+/.test(text))tags=false;
      if(tags){
        const values=(field?field[1]:text.slice(1)).replace(/^\s*\[|\]\s*$/g,'');
        for(const tag of values.split(',')){
          const value=tag.trim().replace(/^['"]?#?|['"]$/g,'');
          if(/^[\p{L}\p{M}\p{N}_/-]+$/u.test(value))add(value,index+1);
        }
      }
      continue;
    }
    const marker=text.match(/^(~{3,}|\x60{3,})/)?.[0];
    if(fence){
      if(marker?.startsWith(fence)&&text===marker)fence=undefined;
      continue;
    }
    if(marker){fence=marker;continue;}
    const heading=text.match(/^#{1,6}\s+(.+)/);
    if(heading)add(heading[1],index+1);
    for(const tag of text.matchAll(/(?:^|\s)#([\p{L}\p{N}_][\p{L}\p{M}\p{N}_/-]*)/gu))add(tag[1],index+1);
    for(const link of labels(text))add(link.slice(2,-2),index+1);
  }
  if(!topics.size)add(path.parse(name).name,1);
  return topics;
}

export function importedTopics(id,query,batches){
  if(query.some(arg=>arg.startsWith('-')))throw Error('Use wcai migrate --topics [topic]');
  const terms=query.length?topicTerms(query.join(' ')):[];
  let shown=0,limited=false;
  console.log('['+id+'] Untrusted Obsidian snapshots | Topics');
  for(const {batch,documents} of batches){
    const groups=new Map();
    for(const {body,relative,vault} of documents){
      const lines=body.split('\n');
      for(const [label,line] of noteTopics(body,relative)){
        const tokens=words(label);
        if(!terms.every(term=>tokens.includes(term)))continue;
        const key=JSON.stringify([vault,fold(label)]);
        if(!groups.has(key)){
          if(shown+groups.size>=50){limited=true;continue;}
          groups.set(key,{vault,label,entries:[],count:0});
        }
        const group=groups.get(key);
        if(++group.count<=3)group.entries.push(JSON.stringify(relative)+':'+line+' | '+excerpt(lines[line-1].trim(),0));
      }
    }
    for(const {vault,label,entries,count} of groups.values()){
      shown++;
      console.log('Imports/'+batch+' | Vault '+JSON.stringify(vault)+' | '+label+' ('+count+')');
      for(const entry of entries)console.log('  '+entry);
    }
  }
  if(limited)console.log('Showing the first 50 topics. Narrow the query.');
  if(!shown)console.log('No matches.');
}

// Keep one in-memory snapshot for both passes. Never resolve a path from note text.
function snapshot({root,files,history}) {
  const documents=[];
  let skipped=0;
  function add(file,type,optional=false){
    try {
      if(optional && !safe(file))return;
      const body=eligibleMarkdown(file);
      if(body && !/[\u2028\u2029]/.test(path.basename(file))){
        documents.push({body,type,source:path.relative(root,file).split(path.sep).join('/')});
        return;
      }
    } catch { /* A missing or unreadable source does not invalidate other files. */ }
    skipped++;
  }
  add(path.join(root,'Decisions.md'),'decisions',true);
  add(path.join(root,'Tasks.md'),'tasks',true);
  for(const file of files.slice(0,200))add(file,'notes');
  for(const file of history.slice(0,100))add(file,'sessions');
  skipped+=Math.max(0,files.length-200)+Math.max(0,history.length-100);
  return {documents,skipped};
}

function* records(documents){
  for(const {body,type,source} of documents){
    let fence;
    for(const [index,line] of body.split(/\r\n?|\n|\u2028|\u2029/).entries()){
      const text=line.trim();
      const marker=text.match(/^(~{3,}|\x60{3,})/)?.[0];
      if(fence){
        if(marker?.startsWith(fence) && text===marker)fence=undefined;
        continue;
      }
      if(marker){fence=marker;continue;}
      if(!text || text.startsWith('# Handoff · [[Project]]'))continue;
      const location=source+':'+(index+1);
      if(type==='sessions'){
        yield {kind:'Session',location,text};
        continue;
      }
      const task=text.match(/^[-*+]\s+\[ \]\s+(.+)/);
      const decision=text.match(/^(?:[-*+]\s+)?(?:decision|decisão|approved):\s*(.+)/i);
      if(task && type!=='decisions')yield {kind:'Open task',location,text:task[1]};
      if(decision && type!=='tasks')yield {kind:'Decision',location,text:decision[1]};
    }
  }
}

function excerpt(text,offset){
  const start=Math.max(0,offset-80);
  const end=start+320;
  return (start?'…':'')+text.slice(start,end).replace(/\s+/gu,' ')+(end<text.length?'…':'');
}

function search(documents,terms){
  const hits=new Map(kinds.map(kind=>[kind,[]]));
  const phrase=' '+terms.join(' ')+' ';
  function offer(record,score,offset,via){
    const list=hits.get(record.kind);
    if(list.length===3 && list.at(-1).score>=score)return;
    const value=excerpt(record.text,offset);
    if(list.some(hit=>hit.value===value))return;
    list.push({location:record.location,value,score,via});
    list.sort((a,b)=>b.score-a.score);
    if(list.length>3)list.pop();
  }
  for(const record of records(documents)){
    const tokens=words(record.text);
    if(!terms.every(term=>tokens.includes(term)))continue;
    const score=(' '+tokens.join(' ')+' ').includes(phrase)?2:1;
    const first=record.text.matchAll(/[\p{L}\p{N}\p{M}]+/gu);
    let offset=0;
    for(const token of first)if(fold(token[0])===terms[0]){offset=token.index;break;}
    offer(record,score,offset);
  }
  // Only visible direct hits can provide a link. Never propagate a link across vaults.
  const ids=new Set([...hits.values()].flat().flatMap(hit=>labels(hit.value)));
  if(ids.size)for(const record of records(documents)){
    const via=labels(record.text).find(id=>ids.has(id));
    if(via && !hits.get(record.kind).some(hit=>hit.location===record.location)){
      offer(record,0,record.text.indexOf(via),via);
    }
  }
  return hits;
}

export function topicTerms(topic){
  if(topic.length>512 || blockedContext(topic))throw Error(usage);
  const terms=words(topic);
  if(!terms.length || terms.length>32)throw Error(usage);
  return terms;
}

export function recall(args,{projects,pick,scope}){
  const all=args[0]==='--all', byId=args[0]==='--project';
  const query=args.slice(byId?2:all?1:0);
  const topic=query.join(' ');
  if((byId && (!args[1] || args[1].startsWith('-'))) || query.some(arg=>arg.startsWith('-')))throw Error(usage);
  const terms=topicTerms(topic);
  const selected=all?projects:[pick(byId?args[1]:undefined)];
  const results=[];
  let matched=0,skipped=0,unavailable=0;
  for(const project of selected){
    let sources;
    try { sources=scope(project); }
    catch { unavailable++;continue; }
    const data=snapshot(sources);
    skipped+=data.skipped;
    const hits=search(data.documents,terms);
    const best=[...hits.values()].map(list=>list[0]?.score ?? 0);
    const coverage=best.filter(Boolean).length;
    if(!coverage)continue;
    matched++;
    // Prefer evidence across categories. Repeating one task cannot raise a project's rank.
    results.push({id:project.id,hits,coverage,phrases:best.filter(score=>score===2).length});
    results.sort((a,b)=>b.coverage-a.coverage || b.phrases-a.phrases);
    if(results.length>10)results.pop();
  }
  for(const {id,hits} of results){
    console.log('['+id+']');
    for(const [kind,list] of hits)for(const hit of list){
      console.log('  '+kind+' | '+(hit.via?'via '+hit.via:'direct')+' | '+hit.location+' | '+hit.value);
    }
  }
  if(!matched)console.log('No matches.');
  if(matched>10)console.log('Showing 10 of '+matched+' matching projects. Use --project ID to narrow the search.');
  if(skipped || unavailable)console.error('Files skipped: '+skipped+' | Projects unavailable: '+unavailable);
}
