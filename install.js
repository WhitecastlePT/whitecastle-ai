import os from 'node:os';
import { inspectTools, locate } from './diagnostics.js';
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
  const pkg = packages[id];
  if (!['win32','linux'].includes(platform)) return;
  if (pkg.npm) return ['npm','install','--global','--ignore-scripts','--registry=https://registry.npmjs.org/',pkg.npm];
  if (platform === 'win32') return ['winget','install','--id',pkg.winget,'--exact','--source','winget','--no-upgrade'];
  if (pkg.apt) return ['apt-get','install','--no-remove','--no-upgrade',pkg.apt];
  if (pkg.flatpak) return ['flatpak','install','--user','flathub',pkg.flatpak];
  if (pkg.brew) return ['brew','install',pkg.brew];
}

export async function install(args) {
  const dry = args.includes('--dry-run');
  const choices = args.filter(arg => arg !== '--dry-run');
  const target = choices[0] ?? 'missing';
  if (choices.length > 1 || (target !== 'missing' && !Object.hasOwn(packages, target))) {
    throw Error('Use wcai install [missing|' + Object.keys(packages).join('|') + '] [--dry-run]');
  }
  const plan = [];
  let unavailable = false;
  const targets = target === 'missing' ? dependencies : [target];
  const recipes = targets.map(id => recipe(id, process.platform));
  const tools = inspectTools([...targets, ...recipes.filter(Boolean).map(command => command[0])]);
  for (const [index, id] of targets.entries()) {
    const tool = tools.get(id);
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
