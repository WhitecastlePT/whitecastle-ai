import { detection, disableColor, inspectTools } from './diagnostics.js';
import { withPrompt, executable, runProcess } from './execution.js';
import { interactive } from './setup.js';
import { launchers } from './launchers.js';
import { documentOption } from './documents.js';
import {ollamaConfig} from './ollama.js';
import {apiChat,compatibleConfig} from './chat-api.js';

const adapters = {
  antigravity: {
    // agy 1.6.7 ignores --mode plan when slash expansion is disabled.
    askArgs:['--disable-slash-commands','--settings',JSON.stringify({permissions:{deny:[
      'read_file(*)','write_file(*)','command(*)','read_url(*)','execute_url(*)','mcp(*)'
    ]}}),'--input-format','stream-json','--output-format','stream-json'],
    chat:'argument',chatArgs:['--prompt-interactive']
  },
  gemini: {askArgs:['--prompt','Respond to the user request above.'],chat:'argument',chatArgs:['--prompt-interactive']},
  'openai-compatible': {ask:'http',chat:'http'},
  ollama: {ask:'loopback',chat:'loopback'},
  claude: {
    askArgs:['--print'], chat:process.platform === 'linux' ? 'stdin' : 'argument',
    notice:'Claude --print skips its workspace trust dialog. Only use ask in trusted directories.'
  },
  codex: {askArgs:['exec','-'], chat:'argument'}
};

const providers = new Map(launchers.providers.map(entry => [entry.id,entry]));

const providerEnv=()=>Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^WCAI_COMPAT_/i.test(key)));

export async function antigravityAccount(args){
  if(args.length!==1 || !['login','status','usage'].includes(args[0]))
    throw Error('Use wcai antigravity login | status | usage');
  if(!interactive() || !process.stderr.isTTY)throw Error('Use an interactive terminal for Antigravity account commands.');
  const command=executable('antigravity');
  if(!command)throw Error('Install Google Antigravity CLI (agy). See docs/PROVIDERS.md.');
  const action=args[0]==='status'?['login','--status']:args;
  const result=await runProcess([...command,...action],undefined,{env:providerEnv()});
  process.exitCode=result.exitCode;
}

export function inspectProviders(action, preferred) {
  const entries = launchers.providers.filter(entry => action !== 'status' || entry.id === preferred);
  const detected = action === 'list' ? null : inspectTools(entries.map(entry => entry.tool).filter(Boolean));
  const rows = entries.map(({id,name,tool,adapter}) => {
    const result = detected?.get(tool);
    const discovery = !tool ? 'unsupported' : !detected ? 'unchecked' :
      result.command ? 'available' : result.detected ? 'unsupported-launcher' : 'missing';
    return {id,name,discovery,ask:adapter ? adapters[adapter].ask??'stdin' : null,chat:adapter ? adapters[adapter].chat : null};
  });
  return {schemaVersion:1,preferred:preferred ?? null,authentication:'unchecked',providers:rows};
}

function printProviders(report) {
  console.log('Preferred provider:', report.preferred ?? 'none', '| Authentication unchecked');
  for (const {id,name,discovery} of report.providers) {
    const status = discovery === 'unsupported' ? 'manual, discovery unavailable' :
      discovery === 'unchecked' ? 'CLI' : detection(id,{
        detected:discovery !== 'missing', command:discovery === 'available'
      });
    console.log(id, '-', name, '-', status);
  }
}

// The command grants one action. A host may restrict it further, never expand it.
function permitted(authorize, provider, mode, action, resource) {
  if (!providers.has(provider) || !resource) return false;
  if (action === 'set-preference') {
    if (mode !== 'use' || resource !== 'profile.provider') return false;
  } else {
    if (!providers.get(provider).adapter || !['chat','ask'].includes(mode)) return false;
    if (action === 'share-context') {
      if (resource !== 'global' && !/^project:[a-z][a-z0-9-]{0,39}$/.test(resource)) return false;
    } else if (action !== 'launch') return false;
  }
  return authorize === undefined || authorize(Object.freeze({provider,mode,action,resource})) === true;
}

export function providerCommand(args, profile, persist, {authorize} = {}) {
  const [action,id,...extra] = args;
  if (action === 'use' && providers.has(id) && !extra.length) {
    if (!permitted(authorize,id,action,'set-preference','profile.provider')) throw Error('Permission denied.');
    persist({ ...profile, provider: id });
    return console.log('Preferred provider:', id, '(preference only)');
  }
  const json = args.at(-1) === '--json';
  const options = json ? args.slice(0,-1) : args;
  const command = options[0] ?? 'list';
  if (options.length > 1 || !['list','detect','status'].includes(command)) {
    throw Error('Use wcai provider list | detect | status [--json] | use <id>');
  }
  const report = inspectProviders(command,profile.provider);
  if (json) return console.log(JSON.stringify(report));
  printProviders(report);
}

const argumentWarning = 'Shared chat context is visible in process arguments.';

function consent(provider, snapshot, usesArguments, signal, items, rebuild,api) {
  console.error([
    'Share project context?',
    'Project: ' + snapshot.project + '  |  Provider: ' + provider,
    'Context: ' + snapshot.size,
    'Sources: ' + snapshot.sources.join(', '),
    'Privacy: Background may contain private data. The provider may retain it.',
    api ? 'Model: '+api.model+' | '+api.target : usesArguments ? argumentWarning : 'Approved context goes to the provider via stdin.',
    api ? 'Approved background is included throughout this session.' : 'The provider keeps its normal workspace access even without context.'
  ].join('\n'));
  return withPrompt(async ask => {
    function show() {
      if (items.length) {
        if (!snapshot.verifyDocuments) throw Error('Document verification unavailable.');
        console.error(snapshot.labels.join('\n'));
      }
      console.error(snapshot.preview);
    }
    if (items.length) show();
    while (true) {
      const menu = '\n[Y] Share context and continue\n[V] View complete context\n' +
        (items.length ? '[R number] Remove a document from this request and review again\n' : '')+
        '[W] Continue without context\n[N] Cancel\nChoice [N]: ';
      const answer = (await ask(menu))?.toLowerCase();
      if (answer === 'v') { show(); continue; }
      if (answer === 'y' || answer === 'yes') return {choice:'share',snapshot};
      if (answer === 'w') return {choice:'omit'};
      const remove = /^r\s+([1-4])$/.exec(answer);
      if (remove && Number(remove[1]) <= items.length) {
        items.splice(Number(remove[1])-1,1);
        snapshot = rebuild();
        console.error('Revised context | '+snapshot.size+' | '+snapshot.sources.join(', '));
        show();
        continue;
      }
      return;
    }
  },signal);
}

export async function request(mode, args, profile, context, {signal,authorize} = {}) {
  if (!['ask','chat'].includes(mode)) throw Error('Unsupported provider action.');
  const usage = 'Use wcai ' + mode + ' [--provider codex|claude|gemini|antigravity|ollama|openai-compatible] [--model NAME] [--share-context|--no-context|--ref ID|--attach FILE]' +
    (mode === 'ask' ? ' "question"' : '');
  let provider, sharing, topic, model, verifyLocal;
  const items = [];
  let i = 0;
  while (args[i]?.startsWith('--')) {
    const option = args[i++];
    if (option === '--') break;
    if (option === '--no-color') disableColor();
    else if (option === '--model' && !model && args[i] && !args[i].startsWith('-')) model=args[i++];
    else if (documentOption(args,i-1,items)) i++;
    else if (option === '--topic' && mode === 'chat' && !topic && args[i]?.trim() &&
        !args[i].startsWith('--') && args[i].length <= 512) topic = args[i++];
    else if (option === '--provider' && !provider && providers.has(args[i])) provider = args[i++];
    else if (['--share-context','--no-context'].includes(option) && !sharing) sharing = option;
    else throw Error(usage);
  }
  const question = args.slice(i).join(' ');
  if (mode === 'chat' ? i !== args.length : !question.trim()) throw Error(usage);
  if (topic && !items.length) throw Error('Use --topic with --ref or --attach in chat.');
  if (items.length && (sharing || !interactive() || !process.stderr.isTTY)) {
    throw Error('Documents require interactive review without --share-context or --no-context.');
  }
  const id = provider ?? profile.provider;
  const entry = providers.get(id);
  if (!entry?.adapter) throw Error('Choose an executable provider with wcai switch codex or wcai switch claude. ' + usage);
  if (mode === 'chat' && !(process.stdin.isTTY && process.stdout.isTTY)) {
    throw Error('Chat requires a terminal. Use wcai ask "question" for redirected output.');
  }
  const adapter = adapters[entry.adapter];
  const stopped = (status,exitCode) => ({provider:id,mode,status,exitCode,transport:'none',inputBytes:0,contextBytes:0});
  if (signal?.aborted) return stopped('cancelled',130);
  const api=id==='ollama'?ollamaConfig(model??profile.ollamaModel):
    id==='openai-compatible'?compatibleConfig(model):undefined;
  if(model && !api)throw Error(usage);
  if(api && mode==='chat' && (!interactive() || !process.stderr.isTTY))throw Error('API chat requires an interactive terminal.');
  const command = api?[api.target]:executable(entry.tool);
  if(!command && id==='antigravity')throw Error('Install Google Antigravity CLI (agy) and sign in with agy login. See docs/PROVIDERS.md.');
  if (!command) throw Error(entry.name + ' unavailable. Check PATH or run wcai install ' + entry.tool +
    ' --dry-run. Windows requires a native executable or supported npm installation.');

  if (!permitted(authorize,id,mode,'launch',command.at(-1))) return stopped('denied',1);
  if (signal?.aborted) return stopped('cancelled',130);
  if (mode === 'ask' && adapter.notice) console.error(adapter.notice);
  const usesArguments = mode === 'chat' && adapter.chat === 'argument';
  let background = '';
  if (sharing === '--share-context' || (!sharing && interactive() && process.stderr.isTTY)) {
    const rebuild = () => Object.freeze({...context(topic ?? question,items.slice())});
    const snapshot = rebuild();
    if (signal?.aborted) return stopped('cancelled',130);
    const decision = sharing ? {choice:'share',snapshot} :
      await consent(entry.name,snapshot,usesArguments,signal,items,rebuild,api);
    if (signal?.aborted || !decision) return stopped('cancelled',signal?.aborted || process.exitCode === 130 ? 130 : 1);
    if (decision.choice === 'share') {
      const {preview,resource,verifyDocuments} = decision.snapshot;
      if (!permitted(authorize,id,mode,'share-context',resource)) return stopped('denied',1);
      verifyDocuments?.();
      verifyLocal=verifyDocuments;
      if (sharing && usesArguments) console.error(argumentWarning);
      background = preview;
    }
  }
  if (signal?.aborted) return stopped('cancelled',130);
  const oneShot = mode === 'ask';
  if(api){
    try{
      const inputBytes=await apiChat(mode,api,background,question,signal,verifyLocal);
      if(signal?.aborted || process.exitCode===130)return stopped('cancelled',130);
      return {provider:id,mode,status:'completed',exitCode:0,transport:adapter.chat,inputBytes,contextBytes:Buffer.byteLength(background)};
    }catch(error){
      if(signal?.aborted || process.exitCode===130)return stopped('cancelled',130);
      throw error;
    }
  }
  const transport = oneShot ? 'stdin' : background ? adapter.chat : 'terminal';
  const input = oneShot ? (background ? background + '\nUser request:\n' : '') + question :
    background ? background + '\nAcknowledge this background and wait for the user request.' : '';
  const argv = oneShot ? [...command,...adapter.askArgs] : transport === 'argument' ? [...command,...(adapter.chatArgs??[]),input] : command;
  const env=providerEnv();
  const capture=id==='antigravity' && oneShot;
  const payload=capture?JSON.stringify({event:'user',message:{content:input}})+'\n':input;
  const {status,exitCode,output} = await runProcess(argv,transport === 'stdin' ? payload : undefined,{oneShot,signal,env,capture});
  if(capture && exitCode===0){
    let results;
    try { results=output.trim().split(/\r?\n/).map(line=>JSON.parse(line)).filter(e=>e.event==='result'); }
    catch { throw Error('Invalid Antigravity event stream.'); }
    const result=results[0]?.result;
    if(results.length!==1 || result?.status!=='SUCCESS' || typeof result.response!=='string' || !result.response.trim())
      throw Error('Antigravity returned no successful answer. Check agy login --status.');
    console.log(result.response.replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,'').trimEnd());
  }
  return {provider:id,mode,status,exitCode,transport,inputBytes:Buffer.byteLength(input),contextBytes:Buffer.byteLength(background)};
}

export async function execute(...args) {
  const result = await request(...args);
  process.exitCode = result.exitCode;
  if (result.status === 'cancelled') console.error('Cancelled.');
  else if (result.status === 'denied') console.error('Permission denied.');
  else if (result.exitCode) console.error(providers.get(result.provider).name + ' request ended with code ' + result.exitCode + '.');
  return result;
}
