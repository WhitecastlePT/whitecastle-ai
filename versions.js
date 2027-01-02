import {execFile} from 'node:child_process';
import os from 'node:os';
import {inspectTools, tools} from './diagnostics.js';
import {confirm} from './execution.js';
import {interactive} from './setup.js';

// Only parse a known version banner. Never print raw output from a launcher.
const banners = {
  npm: /^(\d+\.\d+\.\d+)$/,
  git: /^git version (\d+\.\d+\.\d+(?:\.windows\.\d+)?)(?: \(Apple Git-\d+\))?$/,
  gh: /^gh version (\d+\.\d+\.\d+)(?: \(\d{4}-\d{2}-\d{2}\))?$/,
  codex: /^codex-cli (\d+\.\d+\.\d+)$/,
  claude: /^(\d+\.\d+\.\d+) \(Claude Code\)$/,
  python: /^Python (\d+\.\d+\.\d+)$/,
  docker: /^Docker version (\d+\.\d+\.\d+)(?:, build [\w.-]+)?$/,
  gemini: /^(\d+\.\d+\.\d+)$/,
  antigravity: /^(\d+\.\d+\.\d+)$/,
  ...(process.platform === 'win32' ? {winget:/^v(\d+\.\d+\.\d+)$/} : {})
};

// Reference versions record the CLI help checks in docs/PROVIDERS.md.
const references = {codex:'0.180.0', claude:'2.1.358', antigravity:'1.6.7'};
const triple = /^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/;

export function nodeCompatibility(version, requirement) {
  const minimum = /^>=(\d+)$/.exec(requirement);
  const current = /^v?(\d+)\.\d+\.\d+$/.exec(version);
  if (!minimum || !current) return 'compatibility unknown';
  return Number(current[1]) >= Number(minimum[1]) ? 'compatible' : 'incompatible';
}

export function parseVersion(id, text) {
  if (!Object.hasOwn(banners,id)) return;
  return banners[id].exec(text.trim().split(/\r?\n/,1)[0])?.[1];
}

export function toolCompatibility(id, version, minimum) {
  const core = id === 'git' ? version.replace(/\.windows\.\d+$/,'') : version;
  if (!triple.test(core) || (minimum !== undefined && !triple.test(minimum))) return 'compatibility unknown';
  const current = core.split('.').map(Number);
  if (id === 'python' && current[0] < 3) return 'incompatible with Python 3 profile, review manually';
  if (minimum !== undefined) {
    const required = minimum.split('.').map(Number);
    const i = current.findIndex((part,index) => part !== required[index]);
    if (i !== -1 && current[i] < required[i]) return 'below minimum ' + minimum + ', review manually';
    return 'meets minimum ' + minimum;
  }
  if (id === 'python' && current[0] === 3) return 'matches Python 3 profile';
  return version === references[id] ? 'matches adapter reference' : 'compatibility unknown';
}

function probe(id, [file,...args], minimum) {
  return new Promise(resolve => {
    const child = execFile(file,args,{
      shell:false, windowsHide:true, cwd:os.homedir(), timeout:5000,
      killSignal:'SIGKILL', maxBuffer:16384, encoding:'utf8',
      env:{...process.env, NO_COLOR:'1', GH_NO_UPDATE_NOTIFIER:'1',
        npm_config_update_notifier:'false', CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC:'1'}
    }, (error,stdout) => {
      if (error) return resolve('version unknown (probe failed) | CLI check failed');
      const version = parseVersion(id,stdout);
      if (!version) return resolve('version unknown (unexpected output) | CLI unverified');
      resolve(version + ' (' + toolCompatibility(id,version,minimum) + ') | CLI responded');
    });
    child.stdin?.end();
  });
}

export async function checkVersions(args, integrations, requirement) {
  const known = id => Object.hasOwn(tools,id) || Object.hasOwn(banners,id);
  const [target,option,minimum] = args;
  if ((args.length && !known(target)) || (args.length > 1 &&
      (args.length !== 3 || option !== '--min' || !triple.test(minimum) || !Object.hasOwn(banners,target)))) {
    throw Error('Use wcai doctor --versions [tool [--min X.Y.Z]]');
  }
  const ids = target ? [target] : [...new Set(integrations)];
  console.log('Node.js',process.version,'(requires ' + requirement + ')',
    nodeCompatibility(process.version,requirement));
  if (!ids.length) {
    return console.log(integrations ? 'No integrations selected.' :
      'No saved integration list. Run wcai setup or specify a tool.');
  }
  const detected = inspectTools(ids.filter(known));
  if (ids.some(id => ['codex','claude','gemini','ollama'].includes(id))) {
    console.log('Model readiness unchecked. No model request is made by WCAI.');
  }
  if (ids.some(id => ['codex','claude','gemini','gh'].includes(id))) {
    console.log('Authentication unchecked. Verify sign-in in the native CLI.');
  }
  if (ids.includes('docker')) console.log('Docker daemon unchecked.');
  const pending = [];
  for (const id of ids) {
    const tool = detected.get(id);
    if (!tool) console.log(id,'unsupported integration');
    else if (!tool.detected) console.log(id,'not detected | check PATH');
    else if (!tool.command) console.log(id,'version unknown (unsupported launcher) | file detected, runtime unchecked');
    else if (!Object.hasOwn(banners,id)) console.log(id,'version unknown (no probe) | launcher detected, runtime unchecked');
    else {
      console.log(id,'launcher detected | runtime unchecked until approval');
      pending.push([id,[...tool.command,'--version']]);
    }
  }
  if (!pending.length) return;
  if (!interactive() || !process.stderr.isTTY) {
    throw Error('Version probes require confirmation in an interactive terminal.');
  }
  console.error('These commands run with your permissions and may access the network.');
  for (const [id,command] of pending) console.error(id,JSON.stringify(command));
  if (!await confirm('Run these version checks once?')) {
    console.error('Cancelled. No tools started.');
    return process.exitCode ||= 1;
  }
  for (const [id,command] of pending) console.log(id,await probe(id,command,minimum));
}
