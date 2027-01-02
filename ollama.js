import http from 'node:http';
import {withPrompt} from './execution.js';

export const endpoint='http://127.0.0.1:11434';
export const valid=name=>typeof name==='string' && name.length<=160 &&
  /^[a-z0-9][a-z0-9_.-]*(?:\/[a-z0-9][a-z0-9_.-]*)?(?::[a-z0-9][a-z0-9_.-]*)?$/i.test(name) &&
  !/cloud|remote/i.test(name);

function api(route,data,signal){
  return new Promise((resolve,reject)=>{
    const fail=()=>reject(Error('Local Ollama request failed. Check the service and installed model.'));
    const req=http.request(endpoint+'/api/'+route,{
      agent:false,signal,method:data?'POST':'GET',headers:{'Content-Type':'application/json'}
    },res=>{
      if(res.statusCode!==200){res.destroy();fail();return;}
      const chunks=[];
      let size=0;
      res.on('error',fail);
      res.on('data',chunk=>{
        size+=chunk.length;
        if(size>4*1024*1024){res.destroy();fail();return;}
        chunks.push(chunk);
      });
      res.on('end',()=>{
        try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));}
        catch{fail();}
      });
    });
    const timer=setTimeout(()=>req.destroy(Error('timeout')),data?180000:5000);
    req.once('close',()=>clearTimeout(timer));
    req.once('error',fail);
    req.end(data?JSON.stringify(data):undefined);
  });
}

export async function models(signal){
  const result=await api('tags',undefined,signal);
  if(!Array.isArray(result?.models))throw Error('Invalid Ollama inventory.');
  return result.models.filter(m=>valid(m?.name) && !m.remote_host && !m.remote_model &&
    m.details?.format==='gguf' && Number.isSafeInteger(m.size) && m.size>0);
}

export async function ollamaCommand(args,profile,persist){
  const [action,name]=args;
  if(action==='list' && args.length===1){
    const entries=await models();
    return console.log(entries.map(m=>(profile.ollamaModel===m.name?'* ':'  ')+m.name).join('\n') || 'No supported local models.');
  }
  if(action==='use' && args.length===2 && (await models()).some(m=>m.name===name)){
    persist({...profile,ollamaModel:name});
    return console.log('Selected local model:',name);
  }
  throw Error('Use wcai ollama list or wcai ollama use <installed name>.');
}

export async function localRequest(mode,model,background,question,parent,verify){
  const controller=new AbortController();
  const signal=parent?AbortSignal.any([parent,controller.signal]):controller.signal;
  const messages=background?[{role:'system',content:background}]:[];
  let bytes=Buffer.byteLength(background),sent=0;
  async function turn(input){
    if(!input.trim() || input.length>16000 || messages.length>=60 || bytes+Buffer.byteLength(input)>131072)
      throw Error('Local conversation limit reached. Start another request.');
    if(!valid(model) || !(await models(signal)).some(m=>m.name===model))
      throw Error('Choose an installed model with wcai ollama list and wcai ollama use <name>.');
    verify?.();
    bytes+=Buffer.byteLength(input);
    sent+=bytes;
    messages.push({role:'user',content:input});
    const reply=await api('chat',{model,messages,stream:false,think:false},signal);
    const content=reply?.message?.content;
    if(!reply?.done || typeof content!=='string' || !content.trim())throw Error('Incomplete Ollama response.');
    messages.push({role:'assistant',content});
    bytes+=Buffer.byteLength(content);
    process.stdout.write(content.replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,'')+'\n');
  }
  if(mode==='ask')await turn(question);
  else await withPrompt(async ask=>{
    while(true){
      const line=await ask('Ollama ('+model+') > ');
      if(!line || line==='/exit')return;
      await turn(line);
    }
  },signal,()=>controller.abort());
  return sent;
}
