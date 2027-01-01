import {inspectTools,tools} from './diagnostics.js';
import {confirm} from './execution.js';
import {dependencies,sourceRecipe,readPackageMetadata} from './install.js';
import {toolCompatibility} from './versions.js';

// Each pair compares records from one package manager. A CLI banner may
// describe a different product, e.g. Docker CLI versus Docker Desktop.
export function updateRecipe(id,platform) {
  const source = sourceRecipe(id,platform);
  if (!source) return;
  const [manager,...args] = source;
  switch(manager) {
    case 'npm': {
      const name = args.at(-3);
      return {manager,name,queries:[['ls','--global','--depth=0','--json','--ignore-scripts',name],args]};
    }
    case 'winget':
      return {manager,name:args[2],queries:[['list',...args.slice(1)]]};
    case 'apt-cache':
    case 'brew':
      return {manager,name:args.at(-1),queries:[args]};
    case 'flatpak': {
      const name = args.at(-1);
      return {manager,name,queries:[
        ['info','--user','--show-origin',name],['info','--user','--show-commit',name],
        ['remote-info','--user','--show-commit','flathub',name]
      ]};
    }
  }
}

// Debian policy 5.6.12. Compare epoch, upstream version and revision.
function debianPart(a,b) {
  const rank = ch => ch === '~' ? -1 : !ch || /\d/.test(ch) ? 0 :
    ch.charCodeAt(0) + (/[a-zA-Z]/.test(ch) ? 0 : 256);
  while (a || b) {
    while ((a && /^\D/.test(a)) || (b && /^\D/.test(b))) {
      const diff = rank(a[0])-rank(b[0]);
      if (diff) return diff;
      a = a.slice(1);
      b = b.slice(1);
    }
    const x = /^\d*/.exec(a)[0], y = /^\d*/.exec(b)[0];
    if (BigInt(x) !== BigInt(y)) return BigInt(x) < BigInt(y) ? -1 : 1;
    a = a.slice(x.length);
    b = b.slice(y.length);
  }
  return 0;
}

function debianVersion(text) {
  if (!text || text.length > 96) return;
  const match = /^(?:(\d+):)?(\d[a-zA-Z0-9.+~-]*)$/.exec(text);
  if (!match || text.endsWith('-')) return;
  const [,epoch='0',version] = match;
  const dash = version.lastIndexOf('-');
  return [epoch,dash < 0 ? version : version.slice(0,dash),dash < 0 ? '0' : version.slice(dash+1)];
}

function numericVersion(version) {
  if (typeof version === 'string' && /^\d{1,9}(?:\.\d{1,9}){2,3}$/.test(version)) return version.split('.');
}

function globalVersion(output,name) {
  try {
    const pkg = JSON.parse(output).dependencies?.[name];
    if (pkg && !pkg.invalid && !pkg.link && !pkg.missing && !pkg.extraneous &&
        numericVersion(pkg.version)?.length === 3) return pkg.version;
  } catch { /* No trustworthy local record. */ }
}

function comparePackages(installed,available,apt=false) {
  const parse = apt ? debianVersion : numericVersion;
  const left = parse(installed), right = parse(available);
  if (!left || !right) return;
  let order = 0;
  for (let i=0; !order && i<Math.max(left.length,right.length); i++) {
    order = apt ? debianPart(left[i],right[i]) : Number(left[i] ?? 0)-Number(right[i] ?? 0);
  }
  return {installed,available,status:order < 0 ? 'update available' : order > 0 ? 'installed newer' : 'current'};
}

export function packageVersions({manager,name},[local,remote,ref]) {
  try {
    if (manager === 'npm') {
      const latest = JSON.parse(remote);
      if (latest.name === name && numericVersion(latest.version)?.length === 3) {
        return comparePackages(globalVersion(local,name),latest.version);
      }
    } else if (manager === 'winget') {
      // Match an exact package ID and one unambiguous row, regardless of UI language.
      const rows = local.split(/\r?\n/).map(line=>line.trim().split(/\s+/)).filter(row=>row.includes(name));
      if (rows.length !== 1) return;
      const row = rows[0];
      const fields = row.slice(row.lastIndexOf(name)+1);
      if (fields.at(-1) === 'winget') fields.pop();
      if (fields.length === 2) return comparePackages(...fields);
      if (fields.length === 1 && numericVersion(fields[0])) {
        return {installed:fields[0],status:'no update listed'};
      }
    } else if (manager === 'apt-cache') {
      const lines = local.trim().split(/\r?\n/);
      if (lines[0] !== name+':') return;
      const installed = /^\s*Installed:\s*(\S+)\s*$/.exec(lines[1])?.[1];
      const candidate = /^\s*Candidate:\s*(\S+)\s*$/.exec(lines[2])?.[1];
      return comparePackages(installed,candidate,true);
    } else if (manager === 'brew') {
      const matches = JSON.parse(local).formulae.filter(item=>item.name === name);
      if (matches.length !== 1) return;
      const [formula] = matches;
      if (formula?.installed?.length !== 1 || formula.disabled || formula.pinned) return;
      const result = comparePackages(formula.installed[0].version,formula.versions?.stable);
      if (result && (result.status === 'update available') === formula.outdated) return result;
    } else if (manager === 'flatpak' && local.trim() === 'flathub') {
      const ids = [remote.trim(),ref.trim()];
      if (ids.every(value=>/^[a-f0-9]{64}$/.test(value))) {
        return {status:ids[0] === ids[1] ? 'current revision' : 'different revision, review manually'};
      }
    }
  } catch { /* Never display untrusted manager output. */ }
}

async function lookup(item) {
  const outputs = [];
  for (const command of item.commands) {
    const output = await readPackageMetadata(command);
    if (!output) return;
    if (!outputs.length && item.manager === 'npm' && !globalVersion(output,item.name)) return;
    if (item.manager === 'flatpak' && (outputs.length === 0 ? output.trim() !== 'flathub' :
        !/^[a-f0-9]{64}$/.test(output.trim()))) return;
    outputs.push(output);
  }
  return packageVersions(item,outputs);
}

export async function checkToolUpdates([flag,target],integrations) {
  if (flag !== '--check' || (target !== '--profile' && !dependencies.includes(target))) {
    throw Error('Use wcai update --check <tool|--profile>');
  }
  const selected = target === '--profile' ? integrations : [target];
  if (!selected) throw Error('No saved selection. Run wcai setup or name a tool.');
  if (!selected.length) return console.log('No integrations selected.');
  const ids = [...new Set(selected)];
  const recipes = ids.map(id=>updateRecipe(id,process.platform));
  const found = inspectTools([...ids.filter(id=>Object.hasOwn(tools,id)),
    ...recipes.filter(Boolean).map(recipe=>recipe.manager)]);
  const pending = [];
  for (const [index,id] of ids.entries()) {
    const recipe = recipes[index];
    const tool = found.get(id);
    if (!recipe) {
      console.log(id,'· no update recipe, manage separately');
      continue;
    }
    if (!tool?.detected) {
      console.log(id,'· not detected, skipped');
      continue;
    }
    const prefix = found.get(recipe.manager)?.command;
    if (!tool.command || !prefix) {
      console.log(id,'·',!tool.command ? 'unsupported launcher' : 'manager unavailable','· review manually');
      process.exitCode = 1;
      continue;
    }
    pending.push({...recipe,id,commands:recipe.queries.map(args=>[...prefix,...args])});
  }
  if (!pending.length) return console.log('No package queries to run.');
  console.error('Package metadata only. Managers may contact sources and update caches. No upgrades.');
  for (const {id,commands} of pending) for (const cmd of commands) console.error(id,JSON.stringify(cmd));
  if (!process.stdout.isTTY || !await confirm('Run these package checks once?')) {
    console.error('Cancelled. No queries started.');
    process.exitCode ||= 1;
    return;
  }
  for (const item of pending) {
    const result = await lookup(item);
    const source = item.manager === 'apt-cache' ? 'local APT cache' : item.manager;
    const label = item.id+' ('+source+' '+item.name+')';
    if (!result) {
      console.log(label,'· unknown, check the original installer manually');
      process.exitCode = 1;
      continue;
    }
    const {installed,available,status} = result;
    const fields = [label];
    if (installed) fields.push('installed '+installed);
    if (available) fields.push('candidate '+available);
    fields.push(status);
    if (installed && item.manager !== 'apt-cache') fields.push(toolCompatibility(item.id,installed));
    console.log(fields.join(' | '));
  }
}
