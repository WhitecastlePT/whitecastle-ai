import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {safe,json,dir,save} from './storage.js';
import {inspectTool} from './diagnostics.js';
import {confirm} from './execution.js';
import {interactive} from './setup.js';
import {readPackageMetadata} from './install.js';
import {compareRelease} from './updates.js';
import {parseVersion} from './versions.js';

const packages = {
  wcai:['whitecastle-ai','cli.js'],
  codex:['@openai/codex','bin/codex.js']
};
const hash = (bytes,algorithm='sha256',format='hex') =>
  createHash(algorithm).update(bytes).digest(format);

function archiveBytes(file,expected) {
  const stat = safe(file);
  if (!stat?.isFile() || !stat.size || stat.size > 128*1024*1024) throw Error('Invalid archive size or type.');
  const bytes = fs.readFileSync(file);
  if (hash(bytes) !== expected) throw Error('SHA-256 mismatch. No installation started.');
  return bytes;
}

function installedVersion(folder,name) {
  if (!safe(folder)) return;
  const pkg = json(path.join(folder,'package.json'));
  if (!pkg) return;
  if (pkg.name !== name || typeof pkg.version !== 'string') throw Error('Check the global package manually.');
  return pkg.version;
}

async function inspectArchive(command,name,bytes) {
  const output = await readPackageMetadata(command);
  try {
    const records = JSON.parse(output);
    const pkg = records[0];
    if (Array.isArray(records) && records.length === 1 && pkg.name === name &&
        pkg.integrity === 'sha512-'+hash(bytes,'sha512','base64') && typeof pkg.version === 'string') {
      compareRelease('0.0.0',{tag_name:'v'+pkg.version,draft:false,prerelease:false});
      return pkg.version;
    }
  } catch { /* Do not forward package metadata or npm diagnostics. */ }
  throw Error('Cannot verify archive identity, stable version or npm integrity.');
}

export async function upgrade(args,state) {
  const [mode,id,file,digest] = args;
  const recovery = mode === '--recover';
  if (args.length !== 4 || !(mode === '--apply' && Object.hasOwn(packages,id) || recovery && id === 'wcai') ||
      !/\.tgz$/i.test(file) || !/^[a-f0-9]{64}$/i.test(digest)) {
    throw Error('Use update --apply <wcai|codex> TGZ SHA256 or update --recover wcai TGZ SHA256');
  }
  if (!interactive() || !process.stderr.isTTY) throw Error('Updates require an interactive terminal.');
  const npm = inspectTool('npm').command;
  if (!npm) throw Error('Supported npm launcher required.');
  const [name,entry] = packages[id];
  const archive = path.resolve(file);
  const expected = digest.toLowerCase();
  const bytes = archiveBytes(archive,expected);
  const stage = fs.mkdtempSync(path.join(os.tmpdir(),'wcai-upgrade-'));
  const copy = path.join(stage,'package.tgz');
  const lock = path.join(state,'upgrade.lock');
  const journal = path.join(state,'wcai-recovery.json');
  let locked = false;
  try {
    fs.writeFileSync(copy,bytes,{flag:'wx',mode:0o600});
    const rootQuery = [...npm,'root','--global','--offline','--ignore-scripts'];
    const inspect = [...npm,'pack','--dry-run','--json','--offline','--ignore-scripts',copy];
    console.error('Verified SHA-256',expected,'for',JSON.stringify(archive));
    console.error(JSON.stringify(rootQuery),JSON.stringify(inspect));
    if (!await confirm('Inspect this archive and global npm location offline?')) throw Error('Cancelled. No changes.');
    const root = (await readPackageMetadata(rootQuery))?.trim();
    if (!root || !path.isAbsolute(root) || path.basename(root) !== 'node_modules' ||
        !safe(root)?.isDirectory()) throw Error('Unverified npm root.');
    const folder = path.join(root,name);
    const target = await inspectArchive(inspect,name,bytes);
    const current = installedVersion(folder,name);
    safe(state);
    const record = json(journal);
    if (recovery) {
      if (record?.previous !== target || record?.root !== root || !/^\d+\.\d+\.\d+$/.test(record?.candidate) ||
          (current && current !== record.candidate && current !== target)) {
        throw Error('Recovery requires the recorded prior version and npm root.');
      }
    } else {
      if (record !== undefined) throw Error('Resolve the interrupted WCAI upgrade first.');
      if (!current || current.includes('-')) throw Error('Existing stable global npm installation required.');
      const {status} = compareRelease(current,{tag_name:'v'+target,draft:false,prerelease:false});
      if (status !== 'update available') return console.log('Keep installed version',current,'|',status);
    }
    const install = [...npm,'install','--global','--ignore-scripts','--no-audit','--no-fund',
      ...(id === 'wcai' ? ['--offline'] : ['--registry=https://registry.npmjs.org/']),copy];
    const probe = [process.execPath,path.join(folder,entry),'--version'];
    console.error(recovery ? 'Restore' : 'Upgrade',name,current ?? 'missing','->',target,JSON.stringify(folder));
    console.error(id === 'wcai' ?
      'All projects using this CLI are affected. Keep a separate checkout, backups and the previous trusted archive.' :
      'Finish Codex sessions. npm may download dependencies. Keep the prior archive for manual recovery.');
    console.error(JSON.stringify(install),JSON.stringify(probe));
    if (!await confirm('Replace this global package and verify its version?')) throw Error('Cancelled. No changes.');
    dir(state);
    if (safe(lock)) throw Error('Check for an active update or stale upgrade.lock. See docs/SECURITY.md.');
    fs.mkdirSync(lock,{mode:0o700});
    locked = true;
    if ((await readPackageMetadata(rootQuery))?.trim() !== root || installedVersion(folder,name) !== current ||
        JSON.stringify(json(journal)) !== JSON.stringify(record)) throw Error('Installation changed. Review again.');
    archiveBytes(copy,expected);
    if (id === 'wcai' && !recovery) save(journal,{root,previous:current,candidate:target});
    try {
      await new Promise((resolve,reject)=>{
        const child = execFile(install[0],install.slice(1),{
          cwd:os.homedir(),windowsHide:true,timeout:180000,killSignal:'SIGKILL',
          env:{...process.env,npm_config_update_notifier:'false'}
        },error=>error ? reject(error) : resolve());
        child.stdin?.end();
      });
      if (installedVersion(folder,name) !== target || !safe(probe[1])?.isFile()) throw Error();
      const output = await readPackageMetadata(probe);
      if (!output || (id === 'wcai' ? output.trim() : parseVersion(id,output)) !== target) throw Error();
    } catch {
      throw Error(id === 'wcai' ? 'Update unverified. Use update --recover wcai from a separate checkout.' :
        'Codex update unverified. Check npm and restore the previous package manually.');
    }
    if (id === 'wcai') fs.unlinkSync(journal);
    console.log('Verified global package',name,target);
  } finally {
    if (locked) fs.rmdirSync(lock);
    fs.rmSync(copy,{force:true});
    fs.rmdirSync(stage);
  }
}
