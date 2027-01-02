import http from 'node:http';
import https from 'node:https';
import {withPrompt} from './execution.js';

export function compatibleConfig(override){
  const model=override??process.env.WCAI_COMPAT_MODEL;
  const base=process.env.WCAI_COMPAT_BASE_URL;
  const key=process.env.WCAI_COMPAT_API_KEY;
  if(!model || !/^[a-z0-9][a-z0-9_.:/-]{0,159}$/i.test(model))throw Error('Set WCAI_COMPAT_MODEL or use --model NAME.');
  let url;
  try {url=new URL(base);} catch {throw Error('Set WCAI_COMPAT_BASE_URL to a trusted API base URL including /v1.');}
  if(!/^https?:\/\/[a-z0-9.-]+(?::\d+)?(?:\/[a-z0-9_.-]+)*\/?$/i.test(base) || url.username || url.password ||
     (url.protocol!=='https:' && url.hostname!=='127.0.0.1') || (key && /[^\x21-\x7e]/.test(key)))
    throw Error('Use HTTPS or HTTP on 127.0.0.1 without embedded credentials, query or fragment. Check the API key format.');
  const target=url.href.replace(/\/$/,'')+'/chat/completions';
  return {model,target,async complete(messages,signal){
    const reply=await jsonRequest(target,{model,messages,stream:false},signal,key);
    return reply?.choices?.[0]?.message?.content;
  }};
}

export function jsonRequest(url,data,signal,key,timeout=data?180000:5000){
  return new Promise((resolve,reject)=>{
    const fail=()=>reject(Error(key || url.endsWith('/completions')?'Compatible API request failed. Check the service, model and credentials.':'Local Ollama request failed. Check the service and installed model.'));
    const client=url.startsWith('https:')?https:http;
    const req=client.request(url,{
      agent:false,signal,method:data?'POST':'GET',headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})}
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
    const timer=setTimeout(()=>req.destroy(Error('timeout')),timeout);
    req.once('close',()=>clearTimeout(timer));
    req.once('error',fail);
    req.end(data?JSON.stringify(data):undefined);
  });
}

export async function apiChat(mode,{model,complete},background,question,parent,verify){
  const controller=new AbortController();
  const signal=parent?AbortSignal.any([parent,controller.signal]):controller.signal;
  const messages=background?[{role:'system',content:background}]:[];
  let bytes=Buffer.byteLength(background),sent=0;
  async function turn(input){
    if(!input.trim() || input.length>16000 || messages.length>=60 || bytes+Buffer.byteLength(input)>131072)
      throw Error('Conversation limit reached. Start another request.');
    verify?.();
    bytes+=Buffer.byteLength(input);
    sent+=bytes;
    messages.push({role:'user',content:input});
    const content=await complete(messages,signal,verify);
    if(typeof content!=='string' || !content.trim())throw Error('Incomplete model response.');
    messages.push({role:'assistant',content});
    bytes+=Buffer.byteLength(content);
    process.stdout.write(content.replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,'')+'\n');
  }
  if(mode==='ask')await turn(question);
  else await withPrompt(async ask=>{
    while(true){
      const line=await ask(model+' > ');
      if(!line || line==='/exit')return;
      await turn(line);
    }
  },signal,()=>controller.abort());
  return sent;
}
