import { detection, disableColor, inspectTools } from './diagnostics.js';
import { withPrompt, executable, runProcess } from './execution.js';
import { interactive } from './setup.js';
import { launchers } from './launchers.js';

const adapters = {
  claude: {
    askArgs:['--print'], chat:process.platform === 'linux' ? 'stdin' : 'argument',
    notice:'Claude --print skips its workspace trust dialog. Only use ask in trusted directories.'
  },
  codex: {askArgs:['exec','-'], chat:'argument'}
};

const providers = new Map(launchers.providers.map(entry => [entry.id,entry]));

export function inspectProviders(action, preferred) {
  const entries = launchers.providers.filter(entry => action !== 'status' || entry.id === preferred);
  const detected = action === 'list' ? null : inspectTools(entries.map(entry => entry.tool).filter(Boolean));
  const rows = entries.map(({id,name,tool,adapter}) => {
    const result = detected?.get(tool);
    const discovery = !tool ? 'unsupported' : !detected ? 'unchecked' :
      result.command ? 'available' : result.detected ? 'unsupported-launcher' : 'missing';
    return {id,name,discovery,ask:adapter ? 'stdin' : null,chat:adapter ? adapters[adapter].chat : null};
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

function consent(provider, snapshot, usesArguments, signal) {
  console.error([
    'Share project context?',
    'Project: ' + snapshot.project + '  |  Provider: ' + provider,
    'Context: ' + snapshot.size,
    'Sources: ' + snapshot.sources.join(', '),
    'Privacy: Background may contain private data. The provider may retain it.',
    usesArguments ? argumentWarning : 'Approved context goes to the provider via stdin.',
    'The provider keeps its normal workspace access even without context.'
  ].join('\n'));
  return withPrompt(async ask => {
    const menu = '\n[Y] Share context and continue\n[V] View complete context\n' +
      '[W] Continue without context\n[N] Cancel\nChoice [N]: ';
    while (true) {
      const answer = (await ask(menu))?.toLowerCase();
      if (answer === 'v') { console.error(snapshot.preview); continue; }
      if (answer === 'y' || answer === 'yes') return 'share';
      if (answer === 'w') return 'omit';
      return;
    }
  },signal);
}

export async function request(mode, args, profile, context, {signal,authorize} = {}) {
  if (!['ask','chat'].includes(mode)) throw Error('Unsupported provider action.');
  const usage = 'Use wcai ' + mode + ' [--provider codex|claude] [--share-context|--no-context]' +
    (mode === 'ask' ? ' "question"' : '');
  let provider, sharing;
  let i = 0;
  while (args[i]?.startsWith('--')) {
    const option = args[i++];
    if (option === '--') break;
    if (option === '--no-color') disableColor();
    else if (option === '--provider' && !provider && providers.has(args[i])) provider = args[i++];
    else if (['--share-context','--no-context'].includes(option) && !sharing) sharing = option;
    else throw Error(usage);
  }
  const question = args.slice(i).join(' ');
  if (mode === 'chat' ? i !== args.length : !question.trim()) throw Error(usage);
  const id = provider ?? profile.provider;
  const entry = providers.get(id);
  if (!entry?.adapter) throw Error('Choose an executable provider with wcai switch codex or wcai switch claude. ' + usage);
  if (mode === 'chat' && !(process.stdin.isTTY && process.stdout.isTTY)) {
    throw Error('Chat requires a terminal. Use wcai ask "question" for redirected output.');
  }
  const adapter = adapters[entry.adapter];
  const stopped = (status,exitCode) => ({provider:id,mode,status,exitCode,transport:'none',inputBytes:0,contextBytes:0});
  if (signal?.aborted) return stopped('cancelled',130);
  const command = executable(entry.tool);
  if (!command) throw Error(entry.name + ' unavailable. Check PATH or run wcai install ' + entry.tool +
    ' --dry-run. Windows requires a native executable or supported npm installation.');

  if (!permitted(authorize,id,mode,'launch',command.at(-1))) return stopped('denied',1);
  if (signal?.aborted) return stopped('cancelled',130);
  if (mode === 'ask' && adapter.notice) console.error(adapter.notice);
  const usesArguments = mode === 'chat' && adapter.chat === 'argument';
  let background = '';
  if (sharing === '--share-context' || (!sharing && interactive() && process.stderr.isTTY)) {
    const snapshot = context(question);
    const {preview,resource} = snapshot;
    if (signal?.aborted) return stopped('cancelled',130);
    const choice = sharing ? 'share' : await consent(entry.name,snapshot,usesArguments,signal);
    if (signal?.aborted || !choice) return stopped('cancelled',signal?.aborted || process.exitCode === 130 ? 130 : 1);
    if (choice === 'share') {
      if (!permitted(authorize,id,mode,'share-context',resource)) return stopped('denied',1);
      if (sharing && usesArguments) console.error(argumentWarning);
      background = preview;
    }
  }
  if (signal?.aborted) return stopped('cancelled',130);
  const oneShot = mode === 'ask';
  const transport = oneShot ? 'stdin' : background ? adapter.chat : 'terminal';
  const input = oneShot ? (background ? background + '\nUser request:\n' : '') + question :
    background ? background + '\nAcknowledge this background and wait for the user request.' : '';
  const argv = oneShot ? [...command,...adapter.askArgs] : transport === 'argument' ? [...command,input] : command;
  const {status,exitCode} = await runProcess(argv,transport === 'stdin' ? input : undefined,{oneShot,signal});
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
