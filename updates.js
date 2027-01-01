import {confirm} from './execution.js';

const endpoint = 'https://api.github.com/repos/WhitecastlePT/whitecastle-ai/releases/latest';
const stable = /^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/;

export function compareRelease(current, release) {
  const tag = release?.tag_name;
  if (release?.draft !== false || release.prerelease !== false ||
      typeof tag !== 'string' || !tag.startsWith('v') || !stable.test(tag.slice(1))) {
    throw Error('Invalid stable release metadata.');
  }
  const latest = tag.slice(1);
  const base = current.replace(/-dev\.(0|[1-9]\d*)$/, '');
  if (!stable.test(base)) throw Error('Unsupported local version.');
  const installed = base.split('.').map(Number);
  const available = latest.split('.').map(Number);
  const i = installed.findIndex((part,index) => part !== available[index]);
  const status = i === -1 ? (base === current ? 'current' : 'update available') :
    installed[i] < available[i] ? 'update available' : 'ahead of latest stable';
  return {latest,status};
}

async function latestRelease() {
  const response = await fetch(endpoint,{
    headers:{Accept:'application/vnd.github+json','User-Agent':'Whitecastle-AI'},
    signal:AbortSignal.timeout(10000), redirect:'error', credentials:'omit'
  });
  if (response.status !== 200 || !response.body) {
    await response.body?.cancel();
    throw Error('Release lookup failed.');
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > 262144) throw Error('Release metadata too large.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export async function checkUpdate(args,current) {
  if (args.length !== 1 || args[0] !== '--check') throw Error('Use wcai update --check');
  console.log('Running WCAI:',current);
  console.error('Public release metadata only. No packages will be installed.');
  console.error('GET',endpoint);
  if (!process.stdout.isTTY || !await confirm('Check GitHub once?')) {
    console.error('Cancelled. No request sent.');
    process.exitCode ||= 1;
    return;
  }
  try {
    const {latest,status} = compareRelease(current,await latestRelease());
    console.log('Latest stable WCAI:',latest,'|',status);
  } catch {
    throw Error('Stable release unknown. Check GitHub access or retry later.');
  }
}
