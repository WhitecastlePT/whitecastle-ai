import {createInterface} from 'node:readline';
import {gitSummary} from './workspace.js';
import {executable} from './execution.js';

const tool={name:'git_status',description:'Read aggregate Git status for the selected project',
  inputSchema:{type:'object',properties:{},additionalProperties:false}};
let phase='new';
const empty=value=>value!==null && typeof value==='object' && !Array.isArray(value) && !Object.keys(value).length;

function dispatch({method,params}){
  if(method==='ping')return {};
  if(method==='initialize' && phase==='new' && params?.protocolVersion==='2025-11-25'){
    phase='initializing';
    return {protocolVersion:params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'wcai-git',version:'1.0.0'}};
  }
  if(phase!=='ready')return;
  if(method==='tools/list')return {tools:[tool]};
  if(method==='tools/call' && params?.name===tool.name && empty(params.arguments) && Object.keys(params).length===2){
    phase='done';
    const text=gitSummary(process.cwd(),executable('git'));
    return {isError:!/^Git: (clean|staged )/.test(text),content:[{type:'text',text}]};
  }
}

for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
  let request;
  try{request=JSON.parse(line);}catch{request=null;}
  const id=request?.id??null;
  let result;
  if(request?.jsonrpc==='2.0'){
    if(request.id===undefined){
      if(request.method==='notifications/initialized' && phase==='initializing')phase='ready';
      continue;
    }
    if(typeof id==='string' || Number.isSafeInteger(id))result=dispatch(request);
  }
  console.log(JSON.stringify({jsonrpc:'2.0',id,...(result?{result}:
    {error:{code:-32600,message:'Unsupported or out-of-scope request'}})}));
}
