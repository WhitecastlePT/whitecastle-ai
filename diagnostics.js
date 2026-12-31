import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { styleText } from 'node:util';

export const tools = {
  npm: ['npm'], git: ['git'], gh: ['gh'], claude: ['claude'], codex: ['codex'],
  gemini: ['gemini'], ollama: ['ollama'], obsidian: ['obsidian'],
  docker: ['docker'], python: ['python3', 'python', 'py'],
  ...(process.platform === 'win32' ? { wsl: ['wsl'] } : {})
};

export function available(id) {
  const windows = process.platform === 'win32';
  const suffixes = windows ? ['.exe', '.cmd', '.bat', '.com', '.ps1'] : [''];
  const dirs = (process.env.PATH || '').split(path.delimiter).map(d => windows ? d.replace(/^"|"$/g, '') : d);
  if (windows && id === 'obsidian' && process.env.LOCALAPPDATA) {
    dirs.push(path.join(process.env.LOCALAPPDATA, 'Programs', 'Obsidian'));
  }
  if (windows && id === 'wsl' && process.env.SystemRoot) {
    dirs.push(path.join(process.env.SystemRoot, 'System32'));
  }
  for (const dir of dirs) {
    // Avoid probing UNC shares or paths relative to the current drive.
    if (windows ? !/^[a-z]:[\\/]/i.test(dir) : !path.isAbsolute(dir)) continue;
    for (const name of tools[id]) {
      for (const ext of suffixes) {
        const file = path.join(dir, name + ext);
        try {
          const entry = fs.statSync(file);
          if (!entry.isFile()) continue;
          // A Store launcher alone is insufficient evidence of an interpreter.
          if (windows && id === 'python' && entry.size === 0 &&
              path.basename(dir).toLowerCase() === 'windowsapps') continue;
          fs.accessSync(file, fs.constants.X_OK);
          return true;
        } catch { /* Missing or inaccessible candidate. */ }
      }
    }
  }
  return false;
}

export function detection(id) {
  const found = available(id);
  const label = found ? 'detected' : 'not detected';
  const color = process.env.FORCE_COLOR === '0' ? false :
    process.env.FORCE_COLOR || (process.stdout.isTTY && !process.env.NO_COLOR);
  return color ? styleText(found ? 'green' : 'yellow', label) : label;
}

export function report() {
  console.log(os.type(), os.release(), os.arch(), '| Free memory:', Math.round(os.freemem()/1048576), 'MiB');
  console.log('Node.js', process.version, '| Tool presence only (no runtime checks)');
  for (const id of Object.keys(tools)) console.log(id, detection(id));
}
