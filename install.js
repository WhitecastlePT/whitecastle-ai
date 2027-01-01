import os from 'node:os';
import { inspectTools, locate, tools as knownTools } from './diagnostics.js';
import { confirm, run } from './execution.js';

const packages = {
  git: {winget:'Git.Git', apt:'git'},
  gh: {winget:'GitHub.cli', apt:'gh'},
  claude: {winget:'Anthropic.ClaudeCode', apt:'claude-code'},
  codex: {npm:'@openai/codex'},
  gemini: {npm:'@google/gemini-cli'},
  ollama: {winget:'Ollama.Ollama', brew:'ollama'},
  obsidian: {winget:'Obsidian.Obsidian', flatpak:'md.obsidian.Obsidian'},
  python: {winget:'Python.Python.3.13', apt:'python3'},
  docker: {winget:'Docker.DockerDesktop', apt:'docker.io'}
};

export const dependencies = Object.keys(packages);

export function recipe(id, platform) {
  if (!Object.hasOwn(packages, id) || !['win32','linux'].includes(platform)) return;
  const pkg = packages[id];
  if (pkg.npm) return ['npm','install','--global','--ignore-scripts','--registry=https://registry.npmjs.org/',pkg.npm];
  if (platform === 'win32') return ['winget','install','--id',pkg.winget,'--exact','--source','winget','--no-upgrade'];
  if (pkg.apt) return ['apt-get','install','--no-remove','--no-upgrade',pkg.apt];
  if (pkg.flatpak) return ['flatpak','install','--user','flathub',pkg.flatpak];
  if (pkg.brew) return ['brew','install',pkg.brew];
}

function showPlan(targets) {
  const plan = [];
  let unavailable = false;
  const recipes = targets.map(id => recipe(id, process.platform));
  const tools = inspectTools([...targets, ...recipes.filter(Boolean).map(command => command[0])]);
  for (const [index, id] of targets.entries()) {
    const tool = tools.get(id);
    if (!Object.hasOwn(packages, id)) {
      const state = tool.command ? 'available' : tool.detected ? 'unsupported launcher' : 'not detected';
      console.log(id, '· check only (' + state + ')');
      continue;
    }
    if (tool.detected) {
      console.log(id, 'already detected', tool.command ? '(available)' : '(unsupported launcher)');
      continue;
    }
    const command = recipes[index];
    if (!command) { console.log(id, 'unsupported platform'); unavailable = true; continue; }
    const [manager, ...params] = command;
    const {command:prefix, detected} = tools.get(manager);
    const reason = detected ? '(manager detected but unsupported)' : '(manager unavailable)';
    console.log(id, '·', command.join(' '), prefix ? JSON.stringify(prefix) : reason);
    if (!prefix) { unavailable = true; continue; }
    plan.push({id, argv:[...prefix,...params]});
  }
  return {plan, unavailable};
}

export function previewProfile({profile, integrations}) {
  if (!integrations) throw Error('No saved integration list. Run wcai setup to choose tools.');
  console.log('Profile plan (' + (profile ?? 'saved selections') + ')');
  if (!integrations.length) console.log('No integrations selected.');
  const targets = [];
  for (const id of new Set(integrations)) {
    if (Object.hasOwn(knownTools, id)) targets.push(id);
    else console.log(id, '· unsupported integration, skipped');
  }
  if (targets.length) showPlan(targets);
  console.log('Preview only. No software installed. Versions and runtime health unchecked.');
}

export async function install(args, person) {
  const dry = args.includes('--dry-run');
  if (args.includes('--profile')) {
    if (!dry || args.length !== 2) throw Error('Use wcai install --profile --dry-run');
    return previewProfile(person);
  }
  const choices = args.filter(arg => arg !== '--dry-run');
  const target = choices[0] ?? 'missing';
  if (choices.length > 1 || (target !== 'missing' && !Object.hasOwn(packages, target))) {
    throw Error('Use wcai install [missing|' + dependencies.join('|') + '] [--dry-run] or wcai install --profile --dry-run');
  }
  const {plan, unavailable} = showPlan(target === 'missing' ? dependencies : [target]);
  if (dry) return console.log('Dry run. No changes made. Runtime health unchecked.');
  if (unavailable) process.exitCode = 1;
  if (!plan.length) return;
  console.error('Package managers may download dependencies, run installers or request OS approval.');
  if (!process.stdout.isTTY || !await confirm('Install the listed packages with available managers?')) {
    console.error('Installation requires explicit approval in a terminal. No changes made.');
    return process.exitCode ||= 1;
  }
  for (const {id, argv} of plan) {
    if (locate(id)) continue;
    const code = await run(argv, undefined, {cwd:os.homedir()});
    if (code) {
      console.error('Installation failed for ' + id + '. Check manager output, repositories and permissions.');
      return process.exitCode = code;
    }
    if (!locate(id)) throw Error('Could not verify ' + id + '. Refresh PATH and run wcai doctor.');
    console.log(id, 'verified by local detection');
  }
}
