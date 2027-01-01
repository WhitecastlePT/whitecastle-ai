import os from 'node:os';
import { inspectTools, inspectTool, tools as knownTools } from './diagnostics.js';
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

function showPlan(targets, profileMode = false) {
  const plan = [];
  let unavailable = false;
  const recipes = targets.map(id => recipe(id, process.platform));
  const managers = recipes.filter(Boolean).map(command => command[0]);
  const tools = inspectTools([...targets, ...managers]);
  if (profileMode) {
    const needed = new Set(recipes.flatMap((cmd,i) =>
      cmd && !tools.get(targets[i]).detected ? [cmd[0]] : []));
    for (const id of needed) {
      const {command} = tools.get(id);
      console.log('Required manager:',id,command ? JSON.stringify(command) : 'unavailable');
    }
    if (targets.length) console.log('Selected integrations:');
  }
  for (const [index, id] of targets.entries()) {
    const tool = tools.get(id);
    if (!Object.hasOwn(packages, id)) {
      const state = tool.command ? 'available' : tool.detected ? 'unsupported launcher' : 'not detected';
      console.log(id, '· check only (' + state + ')');
      if (!tool.command) unavailable = true;
      continue;
    }
    if (tool.detected) {
      console.log(id, 'already detected', tool.command ? '(available)' : '(unsupported launcher)');
      if (profileMode && !tool.command) unavailable = true;
      continue;
    }
    const command = recipes[index];
    if (!command) { console.log(id, 'unsupported platform'); unavailable = true; continue; }
    const [manager, ...params] = command;
    const {command:prefix, detected} = tools.get(manager);
    const reason = detected ? '(manager detected but unsupported)' : '(manager unavailable)';
    if (profileMode && prefix) console.log(id, '·', command.join(' '));
    else console.log(id, '·', command.join(' '), prefix ? JSON.stringify(prefix) : reason);
    if (!prefix) { unavailable = true; continue; }
    plan.push({id, argv:[...prefix,...params]});
  }
  return {plan, unavailable};
}

function profilePlan({profile, integrations}) {
  if (!integrations) throw Error('No saved integration list. Run wcai setup to choose tools.');
  console.log('Profile plan (' + (profile ?? 'saved selections') + ')');
  if (!integrations.length) console.log('No integrations selected.');
  const selected = new Set(integrations);
  const targets = [];
  for (const id of selected) {
    if (Object.hasOwn(knownTools, id)) targets.push(id);
    else console.log(id, '· unsupported integration, skipped');
  }
  const result = showPlan(targets,true);
  if (targets.length !== selected.size) result.unavailable = true;
  if (result.unavailable) console.log('Incomplete plan. Review unavailable tools and managers manually.');
  return result;
}

export function previewProfile(person) {
  profilePlan(person);
  console.log('Preview only. No software installed. Versions and runtime health unchecked.');
}

export async function install(args, person) {
  const dry = args.includes('--dry-run');
  if (args.includes('--profile')) {
    if (args.length !== 2 || (!dry && !args.includes('--apply'))) {
      throw Error('Use wcai install --profile --dry-run or wcai install --profile --apply');
    }
    if (dry) return previewProfile(person);
    return applyPlan(profilePlan(person),true);
  }
  const choices = args.filter(arg => arg !== '--dry-run');
  const target = choices[0] ?? 'missing';
  if (choices.length > 1 || (target !== 'missing' && !Object.hasOwn(packages, target))) {
    throw Error('Use wcai install [missing|' + dependencies.join('|') + '] [--dry-run] or wcai install --profile --dry-run');
  }
  const result = showPlan(target === 'missing' ? dependencies : [target]);
  if (dry) return console.log('Dry run. No changes made. Runtime health unchecked.');
  return applyPlan(result);
}

async function applyPlan({plan, unavailable}, profileMode = false) {
  if (unavailable) process.exitCode = 1;
  if (!plan.length) return;
  console.error('Package managers may download dependencies, run installers or request OS approval.');
  if (!process.stdout.isTTY || !await confirm('Install the listed packages with available managers?')) {
    console.error('Installation requires explicit approval in a terminal. No changes made.');
    return process.exitCode ||= 1;
  }
  for (const {id, argv} of plan) {
    const existing = inspectTool(id);
    if (existing.detected) {
      if (profileMode && !existing.command) throw Error(id + ' has an unsupported launcher. Check PATH.');
      continue;
    }
    const code = await run(argv, undefined, {cwd:os.homedir()});
    if (code) {
      console.error('Installation failed for ' + id + '. Check manager output, repositories and permissions.');
      return process.exitCode = code;
    }
    const installed = inspectTool(id);
    if (!installed.detected) throw Error('Could not verify ' + id + '. Refresh PATH and run wcai doctor.');
    if (profileMode && !installed.command) throw Error(id + ' has an unsupported launcher. Check PATH.');
    console.log(id, 'verified by local detection');
  }
}
