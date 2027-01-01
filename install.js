import os from 'node:os';
import { execFile } from 'node:child_process';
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
const npmRegistry = '--registry=https://registry.npmjs.org/';
const noCandidate = 'no candidate in local APT cache';

export function recipe(id, platform) {
  if (!Object.hasOwn(packages, id) || !['win32','linux'].includes(platform)) return;
  const pkg = packages[id];
  if (pkg.npm) return ['npm','install','--global','--ignore-scripts',npmRegistry,pkg.npm];
  if (platform === 'win32') return ['winget','install','--id',pkg.winget,'--exact','--source','winget','--no-upgrade'];
  if (pkg.apt) return ['apt-get','install','--no-remove','--no-upgrade',pkg.apt];
  if (pkg.flatpak) return ['flatpak','install','--user','flathub',pkg.flatpak];
  if (pkg.brew) return ['brew','install',pkg.brew];
}

export function sourceRecipe(id, platform) {
  const command = recipe(id,platform);
  if (!command) return;
  const pkg = packages[id];
  switch (command[0]) {
    case 'npm': return ['npm','view','--json','--ignore-scripts',npmRegistry,pkg.npm,'name','version'];
    case 'winget': return ['winget','show','--id',pkg.winget,'--exact','--source','winget','--disable-interactivity'];
    case 'apt-get': return ['apt-cache','policy',pkg.apt];
    case 'flatpak': return ['flatpak','remote-info','--user','--show-ref','flathub',pkg.flatpak];
    case 'brew': return ['brew','info','--formula','--json=v2',pkg.brew];
  }
}

// Require package-specific evidence. Never echo manager output or error text.
export function sourceEvidence(id, manager, output) {
  if (!Object.hasOwn(packages,id)) return;
  const pkg = packages[id];
  try {
    if (manager === 'npm' && pkg.npm) {
      const data = JSON.parse(output);
      if (data.name === pkg.npm && typeof data.version === 'string' && data.version.trim()) return 'registry metadata found';
    } else if (manager === 'winget' && pkg.winget) {
      if (output.includes('['+pkg.winget+']')) return 'WinGet listing found';
    } else if (manager === 'apt-cache' && pkg.apt) {
      if (!output.trimStart().startsWith(pkg.apt+':')) return;
      const candidate = output.match(/^[ \t]*Candidate:[ \t]*(\S+)[ \t]*$/m)?.[1];
      if (candidate === '(none)') return noCandidate;
      if (candidate && /^[0-9][a-zA-Z0-9.+:~-]*$/.test(candidate)) return 'candidate in local APT cache';
    } else if (manager === 'flatpak' && pkg.flatpak) {
      const [type,name,arch,branch,...rest] = output.trim().split('/');
      if (type === 'app' && name === pkg.flatpak && arch && branch && !rest.length) return 'Flathub reference found';
    } else if (manager === 'brew' && pkg.brew) {
      const data = JSON.parse(output);
      if (data.formulae?.some(f => f.name === pkg.brew && f.versions?.stable)) return 'Homebrew formula found';
    }
  } catch { /* Unrecognized metadata leaves availability unknown. */ }
}

function showPlan(targets, mode = 'catalog') {
  const profileMode = mode !== 'catalog';
  const lookup = mode === 'sources' ? sourceRecipe : recipe;
  const plan = [];
  let unavailable = false;
  const recipes = targets.map(id => lookup(id, process.platform));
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
    plan.push({id, manager, argv:[...prefix,...params]});
  }
  return {plan, unavailable};
}

function profilePlan({profile, integrations}, mode = 'profile') {
  if (!integrations) throw Error('No saved integration list. Run wcai setup to choose tools.');
  const heading = mode === 'sources' ? 'Profile source checks' : 'Profile plan';
  console.log(heading + ' (' + (profile ?? 'saved selections') + ')');
  if (!integrations.length) console.log('No integrations selected.');
  const selected = new Set(integrations);
  const targets = [];
  for (const id of selected) {
    if (Object.hasOwn(knownTools, id)) targets.push(id);
    else console.log(id, '· unsupported integration, skipped');
  }
  const result = showPlan(targets,mode);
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
    if (args.length === 2 && args.includes('--check-sources')) {
      return checkSources(profilePlan(person,'sources'));
    }
    if (args.length !== 2 || (!dry && !args.includes('--apply'))) {
      throw Error('Use wcai install --profile --dry-run, --check-sources or --apply');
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

export function readPackageMetadata([file,...args]) {
  return new Promise(resolve => {
    const child = execFile(file,args,{
      cwd:os.homedir(), shell:false, windowsHide:true, timeout:15000,
      killSignal:'SIGKILL', maxBuffer:131072, encoding:'utf8',
      env:{...process.env, LC_ALL:'C', NO_COLOR:'1', HOMEBREW_NO_AUTO_UPDATE:'1',
        HOMEBREW_NO_ANALYTICS:'1', npm_config_update_notifier:'false', npm_config_fetch_retries:'0'}
    }, (error,stdout) => resolve(error ? undefined : stdout));
    child.stdin?.end();
  });
}

async function checkSources({plan,unavailable}) {
  if (unavailable) process.exitCode = 1;
  if (!plan.length) return console.log('No source queries to run.');
  console.error('Metadata only. Managers may contact sources, send package names and update caches. No installation.');
  for (const {id,argv} of plan) console.error(id,JSON.stringify(argv));
  if (!process.stdout.isTTY || !await confirm('Run these source checks once?')) {
    console.error('Source checks require terminal approval. No queries started.');
    return process.exitCode ||= 1;
  }
  for (const item of plan) {
    const output = await readPackageMetadata(item.argv);
    const evidence = output ? sourceEvidence(item.id,item.manager,output) : undefined;
    console.log(item.id,'·',evidence ?? 'source unknown (query failed or unrecognized response)');
    if (!evidence || evidence === noCandidate) process.exitCode = 1;
  }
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
