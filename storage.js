import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';

function fail(msg){throw Error(msg)}
export function safe(p){
 let st;
 try{st=fs.lstatSync(p)}catch(e){if(e.code==='ENOENT')return null;throw e}
 if(st.isSymbolicLink()||path.relative(p,fs.realpathSync(p))!=='')fail('Link refused: '+p);
 return st;
}
export function dir(p){
 if(!safe(p)){
   try{fs.mkdirSync(p,{mode:0o700})}catch(e){if(e.code!=='EEXIST')throw e}
 }
 if(!safe(p).isDirectory())fail('Invalid directory');
}
export function withLock(state,name,write){
 dir(state);
 const lock=path.join(state,name+'.lock');
 try{fs.mkdirSync(lock,{mode:0o700})}catch(e){
   if(e.code!=='EEXIST')throw e;
   fail('State locked by '+name+'.lock. Check for an active writer before retrying. '+
     'Back up private state before moving a confirmed stale lock aside. See docs/SECURITY.md.');
 }
 try{return write()}finally{fs.rmdirSync(lock)}
}
export function read(p){
 const st=safe(p);
 if(!st?.isFile()||st.size>1024*1024)fail('Missing or oversized file: '+p);
 return fs.readFileSync(p,'utf8');
}
export function json(p,fallback){
 if(!safe(p))return fallback;
 const data=read(p);
 try{return JSON.parse(data)}catch{fail('Invalid JSON in '+path.basename(p)+'. Check the file before retrying.')}
}
export function save(p,value){
 const data=JSON.stringify(value,null,2)+'\n';
 if(Buffer.byteLength(data)>1024*1024)fail('Configuration exceeds the 1 MiB read limit.');
 atomicWrite(p,data);
}

function atomicWrite(p,data,{exclusive=false}={}){
 if(safe(p)&&exclusive)fail('Destination exists. No files replaced.');
 const tmp=p+'.'+randomUUID();
 const fd=fs.openSync(tmp,'wx',0o600);
 try{
   try{fs.writeFileSync(fd,data)}finally{fs.closeSync(fd)}
   if(exclusive&&safe(p))fail('Destination exists. No files replaced.');
   fs.renameSync(tmp,p);
 }catch(error){fs.rmSync(tmp,{force:true});throw error}
}

export function writeNote(folder,body){
 return withLock(folder,'.write',()=>{
   const name=new Date().toISOString().replaceAll(':','-')+'-'+randomUUID().slice(0,8)+'.md';
   const dest=path.join(folder,name);
   atomicWrite(dest,body+'\n',{exclusive:true});
   return dest;
 });
}
