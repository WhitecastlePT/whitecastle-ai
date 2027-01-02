import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { styleText } from 'node:util';
import { launchers } from './launchers.js';

export const tools = {
  npm: ['npm'], git: ['git'], gh: ['gh'], claude: ['claude'], codex: ['codex'],
  gemini: ['gemini'], antigravity: ['agy'], ollama: ['ollama'], obsidian: ['obsidian'],
  docker: ['docker'], python: ['python3', 'python', 'py'],
  ...(process.platform === 'win32' ? { wsl: ['wsl'] } : {})
};

const windows = process.platform === 'win32';
export const local = dir => windows ? /^[a-z]:[\\/]/i.test(dir) : path.isAbsolute(dir);

export function disableColor() {
  delete process.env.FORCE_COLOR;
  process.env.NO_COLOR = '1';
}

export function useColor() {
  const {NO_COLOR, FORCE_COLOR, TERM, NODE_DISABLE_COLORS} = process.env;
  return !NO_COLOR && !NODE_DISABLE_COLORS && TERM !== 'dumb' && FORCE_COLOR !== '0' &&
    Boolean(FORCE_COLOR || process.stdout.isTTY);
}

function extensions() {
  if (!windows) return [''];
  const list = (process.env.PATHEXT || '.COM;.EXE;.BAT;.CMD;.PS1').split(';')
    .map(ext => ext.trim().toLowerCase()).filter(ext => /^\.[a-z0-9]+$/.test(ext));
  return [...new Set(list)];
}

function searchPath(ids) {
  const dirs = (process.env.PATH || '').split(path.delimiter).map(d =>
    windows ? d.trim().replace(/^"(.*)"$/, '$1') : d);
  const appData = process.env.LOCALAPPDATA;
  const aliases = windows && appData && local(appData) && path.join(appData, 'Microsoft', 'WindowsApps');
  if (aliases) dirs.push(aliases);
  const paths = new Map();
  function add(dir, only) {
    if (!local(dir) || paths.has(dir)) return;
    // Skip missing directories once for the whole batch. A protected directory
    // may still allow access by filename, so keep it on permission errors.
    if (ids.size > 1) {
      try { if (!fs.statSync(dir, {throwIfNoEntry:false})?.isDirectory()) return; }
      catch { /* Probe individual files below. */ }
    }
    paths.set(dir, {only, alias:aliases && !path.relative(aliases, dir)});
  }
  for (const dir of new Set(dirs)) add(dir);
  if (aliases && ids.has('obsidian')) add(path.join(appData, 'Programs', 'Obsidian'), 'obsidian');
  if (aliases && ids.has('ollama')) add(path.join(appData, 'Programs', 'Ollama'), 'ollama');
  if (aliases && ids.has('antigravity')) add(path.join(appData,'agy','bin'),'antigravity');
  if (aliases && ids.has('python')) add(path.join(appData, 'Programs', 'Python', 'Python313'), 'python');
  if (windows && ids.has('docker') && process.env.ProgramFiles) {
    add(path.join(process.env.ProgramFiles, 'Docker', 'Docker', 'resources', 'bin'), 'docker');
  }
  if (windows && ids.has('wsl') && process.env.SystemRoot) add(path.join(process.env.SystemRoot, 'System32'), 'wsl');
  return {paths, suffixes:extensions(), cwd:fs.realpathSync.native('.')};
}

function* candidates(id, {paths, suffixes}) {
  if (process.platform === 'linux' && id === 'obsidian') {
    const data = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share');
    for (const base of [data, '/var/lib']) {
      const file = path.join(base, 'flatpak', 'exports', 'bin', 'md.obsidian.Obsidian');
      if (local(file)) yield {file};
    }
  }
  for (const [dir,{only,alias}] of paths) {
    if (only && only !== id) continue;
    for (const name of tools[id] ?? [id]) {
      for (const ext of suffixes) {
        yield {file:path.join(dir, name + ext), alias:alias && ext === '.exe'};
      }
    }
  }
}

// A protected package target may deny stat even when Windows can launch its
// App Execution Alias. Inspect the link and keep the original alias for spawn.
function candidateFile(file, cwd, alias, id) {
  try {
    const dir = path.dirname(file);
    if (!path.relative(cwd,dir)) return false;
    const entry = fs.lstatSync(file, {throwIfNoEntry:false});
    if (!entry) return false;
    if (alias && entry.isSymbolicLink()) {
      const target = path.normalize(fs.readlinkSync(file));
      if (!/^[a-z]:\\(?:Program Files\\)?WindowsApps\\[^\\]+\\.+\.exe$/i.test(target) ||
          /\\AppInstallerPythonRedirector\.exe$/i.test(target)) return false;
      if (path.relative(dir, fs.realpathSync.native(dir)) || !path.relative(cwd,path.dirname(target))) return false;
    } else {
      if (!(entry.isSymbolicLink() ? fs.statSync(file) : entry).isFile()) return false;
      if (windows && id === 'python' && !entry.size &&
          path.basename(dir).toLowerCase() === 'windowsapps') return false;
      const real = fs.realpathSync.native(file);
      if (!local(real) || !path.relative(cwd,path.dirname(real))) return false;
    }
    fs.accessSync(file, fs.constants.X_OK);
    return true;
  } catch { return false; }
}

// Resolve known npm layouts directly. Never interpret script or shim contents.
const {npmEntries} = launchers;

function inspect(id, search) {
  const {cwd} = search;
  let detected;
  for (const {file,alias} of candidates(id, search)) {
    if (!candidateFile(file,cwd,alias,id)) continue;
    detected ??= file;
    if (!windows || /\.(exe|com)$/i.test(file)) return {detected:file, command:[file]};
    if (!/\.(cmd|bat|ps1)$/i.test(file)) continue;
    for (const entry of npmEntries[id] ?? []) {
      const target = path.join(path.dirname(file), 'node_modules', entry);
      if (candidateFile(target,cwd)) {
        return {detected:file, command:entry.endsWith('.js') ? [process.execPath, target] : [target]};
      }
    }
  }
  return {detected};
}

// Scope reuse to one synchronous read. New calls see installs and environment changes.
export function inspectTools(ids) {
  const unique = new Set(ids);
  const search = searchPath(unique);
  return new Map([...unique].map(id => [id, inspect(id, search)]));
}

export function inspectTool(id) {
  return inspectTools([id]).get(id);
}

export function locate(id) {
  return inspectTool(id).detected;
}

export function available(id) {
  return Boolean(inspectTool(id).command);
}

export function detection(id, {detected,command} = inspectTool(id)) {
  const label = command ? 'detected (available)' : detected ? 'detected (unsupported launcher)' : 'not detected';
  return useColor() ? styleText(command ? 'green' : 'yellow', label) : label;
}

export function report() {
  console.log(os.type(), os.release(), os.arch(), '| Free memory:', String(Math.round(os.freemem()/1048576)), 'MiB');
  console.log('Node.js', process.version, '| Tool presence only (no runtime checks)');
  const ids = Object.keys(tools);
  if (windows) ids.push('winget');
  const found = inspectTools(ids);
  for (const [id, result] of found) console.log(id, detection(id, result));
  if (!found.get('npm').command) {
    console.log('The local notebook works without npm. For npm packages, repair npm with your Node.js distribution and reopen the terminal.');
  }
}
