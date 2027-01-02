import {spawn} from 'node:child_process';
import {isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline';

const server=fileURLToPath(new URL('./mcp-server.js',import.meta.url));
const protocolVersion='2025-11-25';
const status=/^Git: (clean|staged \d+ \| unstaged \d+ \| untracked \d+ \| conflicts \d+)$/;

// The only peer is the bundled, single-use server. No user-defined launch commands.
export async function readGitStatus(root,signal){
  signal.throwIfAborted();
  if(!root || !isAbsolute(root))throw Error('Missing MCP project root.');
  const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>
    /^(path|pathext|systemroot|home|userprofile|programfiles|localappdata|appdata|temp|tmp)$/i.test(key)));
  const child=spawn(process.execPath,[server],{cwd:root,env,windowsHide:true,stdio:['pipe','pipe','ignore']});
  const reader=createInterface({input:child.stdout});
  const lines=reader[Symbol.asyncIterator]();
  const stop=()=>child.kill();
  child.on('error',()=>reader.close());
  child.stdin.on('error',stop);
  signal.addEventListener('abort',stop,{once:true});
  const timer=setTimeout(stop,12000);
  const send=message=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...message})+'\n');
  async function request(id,method,params){
    signal.throwIfAborted();
    send({id,method,params});
    const {value}=await lines.next();
    if(!value || value.length>4096)throw Error();
    const reply=JSON.parse(value);
    if(reply.jsonrpc!=='2.0' || reply.id!==id || reply.error || !reply.result)throw Error();
    return reply.result;
  }
  try{
    const init=await request(1,'initialize',{protocolVersion,capabilities:{},clientInfo:{name:'wcai',version:'1.0.0'}});
    if(init.protocolVersion!==protocolVersion || !init.capabilities?.tools)throw Error();
    send({method:'notifications/initialized'});
    const {tools}=await request(2,'tools/list',{});
    if(tools.length!==1 || tools[0].name!=='git_status' || tools[0].inputSchema?.additionalProperties!==false)throw Error();
    const {isError,content}=await request(3,'tools/call',{name:'git_status',arguments:{}});
    if(isError || content.length!==1 || content[0].type!=='text' || typeof content[0].text!=='string' ||
       !status.test(content[0].text))throw Error();
    signal.throwIfAborted();
    return content[0].text;
  }catch{
    throw Error('MCP git_status failed. Check the trusted project root and Git installation.');
  }finally{
    clearTimeout(timer);
    signal.removeEventListener('abort',stop);
    child.stdin.end();
    if(child.exitCode===null)stop();
  }
}
