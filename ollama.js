import {jsonRequest} from './chat-api.js';
export const endpoint='http://127.0.0.1:11434';
export const valid=name=>typeof name==='string' && name.length<=160 &&
  /^[a-z0-9][a-z0-9_.-]*(?:\/[a-z0-9][a-z0-9_.-]*)?(?::[a-z0-9][a-z0-9_.-]*)?$/i.test(name) &&
  !/cloud|remote/i.test(name);

export async function models(signal){
  const result=await jsonRequest(endpoint+'/api/tags',undefined,signal);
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

export function ollamaConfig(model){
  if(!valid(model))throw Error('Use wcai ollama list, then wcai ollama use NAME or --model NAME.');
  return {model,target:endpoint,async complete(messages,signal,verify){
    if(!(await models(signal)).some(m=>m.name===model))throw Error('Choose an installed model with wcai ollama list and wcai ollama use <name>.');
    verify?.();
    const reply=await jsonRequest(endpoint+'/api/chat',{model,messages,stream:false,think:false},signal);
    return reply?.done && reply.message?.content;
  }};
}
