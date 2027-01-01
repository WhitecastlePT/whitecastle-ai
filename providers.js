import { detection, disableColor, inspectTools } from './diagnostics.js';
import { withPrompt, executable, run } from './execution.js';
import { interactive } from './setup.js';

function cliAdapter(name, tool, askArgs, {askNotice, chatStdin=false} = {}) {
  return {
    name, tool, chatStdin,
    prepare(mode) {
      const command = executable(tool);
      if (!command) throw Error(name + ' unavailable. Check PATH or run wcai install ' + tool +
        ' --dry-run. Windows requires a native executable or supported npm installation.');
      if (mode === 'ask' && askNotice) console.error(askNotice);
      return ({question, background}) => {
        if (mode === 'ask') {
          const input = (background ? background + '\nUser request:\n' : '') + question;
          return run([...command, ...askArgs], input, {oneShot:true});
        }
        if (!background) return run(command);
        const initial = background + '\nAcknowledge this background and wait for the user request.';
        return chatStdin ? run(command, initial) : run([...command, initial]);
      };
    }
  };
}

export const providers = new Map([
  ['claude', cliAdapter('Claude Code', 'claude', ['--print'], {
    askNotice:'Claude --print skips its workspace trust dialog. Only use ask in trusted directories.',
    chatStdin:process.platform === 'linux'
  })],
  ['codex', cliAdapter('OpenAI Codex CLI', 'codex', ['exec', '-'])],
  ['gemini', { name: 'Gemini CLI', tool: 'gemini' }],
  ['ollama', { name: 'Ollama', tool: 'ollama' }],
  ['openai-compatible', { name: 'OpenAI-compatible API' }],
  ['local', { name: 'Local model' }]
]);

export function providerCommand([action = 'list', id, ...extra], profile, persist) {
  if (action === 'use' && providers.has(id) && !extra.length) {
    persist({ ...profile, provider: id });
    return console.log('Preferred provider:', id, '(preference only)');
  }
  if (id !== undefined || !['list', 'detect', 'status'].includes(action)) {
    throw Error('Use wcai provider list | detect | status | use <id>');
  }
  console.log('Preferred provider:', profile.provider ?? 'none', '| Authentication unchecked');
  if (action === 'status' && !profile.provider) return;
  const entries = [...providers].filter(([key]) => action !== 'status' || key === profile.provider);
  const tools = action === 'list' ? null : inspectTools(entries.map(([,a]) => a.tool).filter(Boolean));
  for (const [key, adapter] of entries) {
    const status = adapter.tool ? (tools ? detection(adapter.tool, tools.get(adapter.tool)) : 'CLI') : 'manual, discovery unavailable';
    console.log(key, '-', adapter.name, '-', status);
  }
}

const argumentWarning = 'Shared chat context is visible in process arguments.';

function consent(provider, snapshot, usesArguments) {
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
      if (answer === 'y' || answer === 'yes') return snapshot.preview;
      if (answer === 'w') return '';
      return;
    }
  });
}

export async function execute(mode, args, profile, context) {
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
  const adapter = providers.get(id);
  if (!adapter?.prepare) throw Error('Choose an executable provider with wcai switch codex or wcai switch claude. ' + usage);
  if (mode === 'chat' && !(process.stdin.isTTY && process.stdout.isTTY)) {
    throw Error('Chat requires a terminal. Use wcai ask "question" for redirected output.');
  }
  const launch = adapter.prepare(mode);
  const usesArguments = mode === 'chat' && !adapter.chatStdin;
  let prompt = '';
  if (sharing === '--share-context') {
    prompt = context(question).preview;
    if (usesArguments) console.error(argumentWarning);
  } else if (!sharing && interactive() && process.stderr.isTTY) {
    prompt = await consent(adapter.name, context(question), usesArguments);
    if (prompt === undefined) {
      console.error('Cancelled.');
      return process.exitCode ||= 1;
    }
  }
  process.exitCode = await launch({question, background:prompt});
  if (process.exitCode && ![130,143].includes(process.exitCode)) {
    console.error(adapter.name + ' request ended with code ' + process.exitCode + '.');
  }
}
