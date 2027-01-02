import path from 'node:path';
import {safe,read} from './storage.js';
import {blockedContext,sensitiveName} from './redaction.js';
import { styleText } from 'node:util';
import { detection, inspectTools, local, useColor } from './diagnostics.js';
import { dependencies } from './install.js';
import { executable, promptLine, run } from './execution.js';

// Wrap before styling. Keep combining marks and emoji sequences together.
function wrap(text, width) {
  const lines = [];
  let line = '', used = 0;
  const segments = new Intl.Segmenter('en', {granularity:'grapheme'});
  for (const word of text.split(/\s+/)) {
    const chars = [...segments.segment(word)].map(({segment}) => ({
      segment, cells:/[\p{Emoji_Presentation}\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\uff01-\uff60]/u.test(segment) ? 2 : 1
    }));
    if (used && used + 1 + chars.reduce((n,c) => n+c.cells,0) > width) {
      lines.push(line); line = ''; used = 0;
    }
    if (used) { line += ' '; used++; }
    for (const {segment,cells} of chars) {
      if (used + cells > width) { lines.push(line); line = ''; used = 0; }
      line += segment;
      used += cells;
    }
  }
  return [...lines,line];
}

export function dashboard({version, person, project, ready, catalog, stack, latest, memory, sessionCount, globalCount, ascii}) {
  const env = process.env;
  const width = Math.max(12, Math.min(96, process.stdout.columns || Number(env.COLUMNS) || 80));
  const plain = ascii || env.TERM === 'dumb' || /^(C|POSIX)$/i.test(env.LC_ALL || env.LC_CTYPE || env.LANG);
  const color = useColor();
  const paint = (style,value) => color && style ? styleText(style,value) : value;
  const sep = plain ? ' | ' : ' · ';
  function row(label, value, style) {
    const compact = width < 32;
    const indent = compact ? 2 : 12;
    const clean = value.replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g, ' ');
    if (compact) console.log(paint('cyan',label));
    for (const [i,line] of wrap(clean,width-indent).entries()) {
      const prefix = compact || i ? ' '.repeat(indent) : paint('cyan',label.padEnd(indent));
      console.log(prefix + paint(style,line));
    }
  }
  const tools = inspectTools(dependencies);
  const missing = dependencies.filter(id => !tools.get(id).detected);
  const status = id => tools.get(id).command ? 'available' : tools.get(id).detected ? 'unsupported launcher' : 'unavailable';
  const title = 'WCAI ' + version + (width >= 32 ? sep + 'Whitecastle AI' : '');
  console.log(paint('bold',title));
  console.log(paint('dim',(plain ? '-' : '─').repeat(width)));
  row('User',person.name + sep + 'Language: ' + person.language);
  row('Project',project?.id ?? 'global');
  row('Stack',project ? stack(project.root) : 'No active project');
  row('Vault',ready ? 'Available' : project ? 'Missing' : 'No active project',ready ? 'green' : 'yellow');
  const notes = (count,scope) => count + ' ' + scope + (count === 1 ? ' note' : ' notes');
  row('Memory',notes(memory.length,'project') + sep + notes(globalCount,'global'));
  row('Sessions',String(sessionCount) + (latest ? sep + 'Latest: ' + path.basename(latest) : ''));
  row('Catalog',Object.keys(catalog.agents).length + ' agents' + sep + Object.keys(catalog.skills).length + ' skills');
  console.log();
  row('Providers','Preferred provider: ' + (person.provider ?? 'none'),'bold');
  row('Chat / ask','Codex: ' + status('codex') + sep + 'Claude: ' + status('claude'));
  row('CLI only','Gemini: ' + status('gemini') + sep + 'Ollama: ' + status('ollama'));
  row('Missing',missing.join(', ') || 'No missing dependencies',missing.length ? 'yellow' : 'green');
  row('Checks','Runtime and login unchecked','dim');
  row('Brief','wcai brief [project]');
}

export function brief(projects,sources,now=new Date()) {
  const since=new Date(now);
  since.setDate(since.getDate()-1);
  since.setHours(0,0,0,0);
  if(!projects.length)return console.log('No registered projects.');
  console.log('Local brief | Open tasks | Decisions edited since yesterday (local time)');
  for(const project of projects){
    let data;
    try { data=sources(project); }
    catch { console.log('Project unavailable.'); continue; }
    console.log('\n'+project.id+' | wcai resume '+project.id);
    let skipped=0;
    function inspect(file){
      try {
        const name=path.basename(file);
        const st=safe(file);
        if(st?.isFile() && st.nlink===1 && st.size<=65536 && !sensitiveName(name) && !blockedContext(name)){
          const body=read(file);
          if(!blockedContext(body))return {body,name,mtime:st.mtime};
        }
      } catch { /* Continue with other readable notes. */ }
      skipped++;
    }
    const session=data.latest && inspect(data.latest);
    if(session)console.log('Latest session ('+session.name+'): '+session.body.trim().replace(/\s+/g,' ').slice(0,300));
    else console.log(data.latest?'Latest session withheld.':'No saved sessions.');
    let count=0;
    for(const file of data.files.slice(0,200)){
      const note=inspect(file);
      if(!note)continue;
      for(const [index,line] of note.body.split(/\r?\n/).entries()){
        const task=line.match(/^\s*[-*+] \[ \]\s+(.+)/);
        const decision=note.mtime>=since && note.mtime<=now && line.match(/^\s*(?:decision|decisão):\s*(.+)/i);
        if(!task && !decision)continue;
        if(++count<=10)console.log((task?'Open':'Decision')+' ('+note.name+':'+(index+1)+'): '+(task||decision)[1].slice(0,240));
      }
    }
    if(count>10)console.log('Additional matches: '+(count-10));
    skipped+=Math.max(0,data.files.length-200);
    if(skipped)console.log('Files skipped: '+skipped);
  }
}

export async function sessionCommand(args, {pick, sessions, note, notes, text, read}) {
  const [action, ...rest] = args;
  const usage = 'Use wcai session list | show [filename] | resume [project] | save "summary"';
  if (!['list','show','resume'].includes(action)) {
    const folder = sessions(pick());
    if (action === 'save' && !rest.length) {
      const summary = await promptLine('Enter the reviewed summary to save (one line): ');
      if (!summary) throw Error(usage);
      rest.push(summary);
    }
    const words = action === 'save' || action === '--' ? rest : args;
    return note(folder, '# Handoff · [[Project]]\n\n' + text(words));
  }
  if (rest.length > (action === 'list' ? 0 : 1)) throw Error(usage);
  const files = notes(sessions(pick(action === 'resume' ? rest[0] : undefined)));
  const names = files.map(file => path.basename(file));
  if (action === 'list') return console.log(names.join('\n') || 'No saved sessions.');
  const index = action === 'show' && rest.length ? names.indexOf(rest[0]) : 0;
  if (index < 0) throw Error('Unknown session. Use wcai session list.');
  const file = files[index];
  console.log(file ? file + '\n' + read(file) : 'No saved sessions.');
}

function windowsVaults(json) {
  const appData = process.env.APPDATA;
  if (!appData || !local(appData)) return;
  try {
    return json(path.join(appData, 'obsidian', 'obsidian.json'))?.vaults;
  } catch {
    // The local list is optional. Fall back to the absolute note path.
  }
}

// A bare name can select a different folder or be interpreted as a vault ID.
export function windowsObsidianUri(root, vaults) {
  const name = path.win32.basename(root);
  const entries = vaults && typeof vaults === 'object' && !Array.isArray(vaults)
    ? Object.values(vaults) : [];
  const paths = entries.map(v => v?.path);
  const matches = paths.every(p => typeof p === 'string') ?
    paths.filter(p => path.win32.basename(p).toLowerCase() === name.toLowerCase()) : [];
  const unique = matches.length === 1 && path.win32.normalize(matches[0]) === root &&
    !/^[a-f0-9]{16}$/i.test(name);
  const value = unique ? name : path.win32.join(root, 'Project.md');
  // Encode the remaining reserved punctuation left by encodeURIComponent.
  const encoded = encodeURIComponent(value).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  return (unique ? 'obsidian://open?vault=' : 'obsidian://open?path=') + encoded;
}

// Keep the command constant. Only the percent-encoded URI travels over stdin.
const openObsidian = String.raw`
$ErrorActionPreference = 'Stop'
$uri = [Console]::In.ReadToEnd()
if ($uri -cnotmatch '\Aobsidian://open\?(vault|path)=([A-Za-z0-9._~-]|%[0-9A-F]{2})+\z') { exit 10 }
try {
  $key = [Microsoft.Win32.Registry]::ClassesRoot.OpenSubKey('obsidian')
  if (!$key -or $null -eq $key.GetValue('URL Protocol')) { exit 11 }
  $command = $key.OpenSubKey('shell\open\command')
  if (!$command -or (!$command.GetValue('') -and !$command.GetValue('DelegateExecute'))) { exit 11 }
} catch { exit 12 }
try { Start-Process -FilePath $uri -ErrorAction Stop } catch { exit 13 }
`;

async function dispatchWindows(uri) {
  const system = process.env.SystemRoot;
  if (!system || !local(system)) throw Error('Missing or invalid SystemRoot. Check your Windows environment.');
  const powershell = path.join(system, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const code = await run([powershell, '-NoProfile', '-NonInteractive', '-Command', openObsidian],
    uri, {windowsHide:true});
  if (code === 10) throw Error('Invalid Obsidian URI. Check the vault path.');
  if (code === 11) throw Error('Missing obsidian:// registration. Start Obsidian once and check Windows default apps.');
  if (code === 12) throw Error('Could not check obsidian:// registration. Check registry access.');
  if (code === 13) throw Error('Windows could not dispatch the URI. Check the obsidian:// association in Default apps.');
  if (code) throw Error('Windows PowerShell exited with code ' + code + '. Check PowerShell permissions.');
}

export async function vaultCommand(args, {pick, vault, safe, projects, json}) {
  const [action, id] = args;
  // Preserve the original single-argument form even for IDs such as "open".
  const legacy = args.length === 1 && projects.some(p => p.id === action);
  if (!args.length || legacy || !['path','open','status'].includes(action)) {
    if (args.length > 1) throw Error('Use wcai vault path | status | open [project]');
    return console.log(vault(pick(action).id));
  }
  if (args.length > 2) throw Error('Expected at most one project ID.');
  const root = vault(pick(id).id);
  if (action === 'path') return console.log(root);
  if (action === 'status') {
    console.log('Vault:', root, '| Markdown available');
    console.log('Obsidian:', detection('obsidian'), '(URI registration unchecked)');
    return;
  }
  const manual = 'Open this folder manually in Obsidian: ' + root;
  const file = path.join(root, 'Project.md');
  if (!safe(file)?.isFile()) throw Error(manual);
  if (process.platform === 'win32') {
    try { await dispatchWindows(windowsObsidianUri(root, windowsVaults(json))); }
    catch (error) { throw Error(error.message + ' ' + manual); }
    console.log('Windows accepted the Obsidian URI. Application startup and vault opening unverified.' +
      '\nIf needed, open this folder manually in Obsidian: ' + root);
    return;
  }
  const uri = 'obsidian://open?path=' + encodeURIComponent(file);
  const opener = executable(process.platform === 'darwin' ? 'open' : 'xdg-open');
  if (!opener) throw Error('No URI launcher found. ' + manual);
  let code;
  try { code = await run([...opener, uri]); }
  catch (error) { throw Error(error.message + ' ' + manual); }
  if (code) throw Error('URI launcher exited with code ' + code + '. ' + manual);
  console.log('URI launcher started (exit ' + code + '). Obsidian dispatch unverified. ' + manual);
}
