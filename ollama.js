import {jsonRequest} from './chat-api.js';
import {confirm} from './execution.js';
export const endpoint='http://127.0.0.1:11434';
export const valid=name=>typeof name==='string' && name.length<=160 &&
  /^[a-z0-9][a-z0-9_.-]*(?:\/[a-z0-9][a-z0-9_.-]*)?(?::[a-z0-9][a-z0-9_.-]*)?$/i.test(name) &&
  !/cloud|remote/i.test(name);

async function inventory(signal){
  const result=await jsonRequest(endpoint+'/api/tags',undefined,signal);
  if(!Array.isArray(result?.models))throw Error('Invalid Ollama inventory.');
  return result.models;
}

export async function models(signal){
  return (await inventory(signal)).filter(m=>valid(m?.name) && !m.remote_host && !m.remote_model &&
    m.details?.format==='gguf' && Number.isSafeInteger(m.size) && m.size>0);
}

export async function ollamaCommand(args,profile,persist){
  const [action,name]=args;
  if(action==='pull' && args.length===2){
    if(!valid(name) || !/^[a-z0-9][a-z0-9_-]*(?:\.[a-z0-9_-]+)*:[a-z0-9][a-z0-9_.-]*$/.test(name))
      throw Error('Use an explicit lowercase library model:tag.');
    const installed=async()=>(await inventory()).some(m=>m?.name===name);
    if(await installed())return console.log('Already installed. No download:',name);
    console.error('Download '+name+' through '+endpoint+' from the Ollama registry.\n'+
      'Size unknown. This can consume several GB of bandwidth and disk space. Model selection stays unchanged.');
    if(!await confirm('Download this model?'))throw Error('Download cancelled.');
    if(await installed())return console.log('Already installed. No download:',name);
    console.error('Downloading. The Ollama service may continue if interrupted.');
    const result=await jsonRequest(endpoint+'/api/pull',{model:name,stream:false},undefined,undefined,1800000);
    if(result?.status!=='success' || !(await models()).some(m=>m.name===name))
      throw Error('No verified local model. Check wcai ollama list.');
    return console.log('Verified local model:',name);
  }
  if(action==='list' && args.length===1){
    const entries=await models();
    return console.log(entries.map(m=>(profile.ollamaModel===m.name?'* ':'  ')+m.name).join('\n') || 'No supported local models.');
  }
  if(action==='use' && args.length===2 && (await models()).some(m=>m.name===name)){
    persist({...profile,ollamaModel:name});
    return console.log('Selected local model:',name);
  }
  throw Error('Use wcai ollama list, wcai ollama use NAME or wcai ollama pull model:tag.');
}

export function ollamaConfig(model){
  if(!valid(model))throw Error('Use wcai ollama list, then wcai ollama use NAME or --model NAME.');
  return {model,target:endpoint,async complete(messages,signal,verify){
    if(!(await models(signal)).some(m=>m.name===model))throw Error('Choose an installed model with wcai ollama list and wcai ollama use <name>.');
    verify?.();
    const reply=await jsonRequest(endpoint+'/api/chat',{model,messages,stream:false,think:false},signal);
    return reply?.done && reply.message?.content;
  }};
}
