import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {inside} from './projects.js';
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
  const tools = inspectTools([...dependencies,'antigravity']);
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
  row('CLI status','Gemini: ' + status('gemini') + sep + 'Ollama: ' + status('ollama'));
  row('Google','Antigravity: '+status('antigravity'));
  row('Missing',missing.join(', ') || 'No missing dependencies',missing.length ? 'yellow' : 'green');
  row('Checks','Runtime and login unchecked','dim');
  row('Brief','wcai brief [project] [--git]');
  row('Recall','wcai recall --all "topic"');
}

function continuity(invoke,session,state,pt=false){
  const head=invoke(['log','-1','--no-show-signature','--format=%H %ct','HEAD','--']);
  const match=!head.error && head.status===0 && /^([a-f0-9]{40}|[a-f0-9]{64}) (\d{1,12})$/.exec(head.stdout.trim());
  if(!match)return state+(pt?'\nHEAD indisponível. Atualidade da sessão por verificar.':'\nHEAD unavailable. Handoff freshness unchecked.');
  const [,hash,seconds]=match;
  const saved=session?.body.match(/\bcommit ([a-f0-9]{7,64})\b/i)?.[1].toLowerCase();
  const timestamp=session?.name.match(/^(\d{4}-\d\d-\d\dT\d\d)-(\d\d)-(\d\d\.\d{3}Z)-/);
  const date=timestamp && Date.parse(timestamp[1]+':'+timestamp[2]+':'+timestamp[3]);
  let status=pt?'Sem referência de sessão comparável.':'No comparable handoff.';
  if(saved){
    if(hash.startsWith(saved))status=pt?'O commit da sessão coincide com HEAD.':'Handoff matches HEAD.';
    else status=pt?'HEAD difere do commit '+saved+' da sessão. Reveja o resumo.':
      'HEAD differs from saved commit '+saved+'. Review the handoff.';
  }else if(Number.isFinite(date) && Number(seconds)*1000>date){
    status=pt?'A data de HEAD é posterior à da sessão. Reveja o resumo.':'HEAD is newer than the handoff. Review the handoff.';
  }
  const tag=invoke(['describe','--tags','--abbrev=0','--match','v[0-9]*','HEAD']);
  const version=!tag.error && tag.status===0 && /^v\d{1,9}\.\d{1,9}\.\d{1,9}$/.test(tag.stdout.trim())?
    (pt?' Etiqueta de versão mais próxima ':' Nearest version tag ')+tag.stdout.trim()+'.':'';
  return {state,hash:hash.slice(0,12),version,status};
}

export function gitSummary(root,command,runGit=spawnSync,review){
  const result=gitReport(root,command,runGit,review);
  if(typeof result==='string')return result;
  const {state,hash,version,status}=result;
  return state+'\nHEAD '+hash+'.'+version+' '+status;
}

function gitReport(root,command,runGit,review) {
  const pt=review?.pt;
  const unavailable=pt?'Git: indisponível. Atualidade por verificar.':'Git: unavailable';
  try {
    if(!local(root) || !safe(root)?.isDirectory())return unavailable;
    const metadata=path.join(root,'.git');
    const entry=safe(metadata);
    if(!entry)return pt?'Git: sem repositório na raiz do projeto.':'Git: no repository at project root';
    if(!entry.isDirectory())return pt?'Git: metadados separados não suportados.':'Git: separate metadata unsupported';
    if(!command || inside(root,command[0]))return unavailable;
    const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^GIT_/i.test(key)));
    Object.assign(env,{GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0',GIT_ALLOW_PROTOCOL:'',GIT_NO_LAZY_FETCH:'1'});
    const base=['--no-pager','--git-dir',metadata,'--work-tree',root,'-c','core.fsmonitor=false'];
    const invoke=args=>runGit(command[0],[...base,...args],{
      cwd:root,env,windowsHide:true,shell:false,timeout:5000,maxBuffer:1024*1024,
      encoding:'utf8',stdio:['ignore','pipe','ignore']
    });
    // Attribute filters can start external programs even during a status check.
    const filters=invoke(['config','--null','--name-only','--get-regexp','^filter[.].*[.](clean|process)$']);
    if(filters.error || ![0,1].includes(filters.status))return unavailable;
    const drivers=new Set(filters.stdout.split('\0').filter(Boolean).map(key=>key.slice(0,key.lastIndexOf('.'))));
    if(drivers.size>64)return unavailable;
    for(const driver of drivers){
      if(!/^filter\.[a-z0-9_.-]+$/i.test(driver))return unavailable;
      base.push('-c',driver+'.clean=','-c',driver+'.process=','-c',driver+'.required=false');
    }
    const result=invoke(['status','--porcelain=v1','-z','--no-renames','--untracked-files=all','--ignore-submodules=all']);
    if(result.error || result.status!==0)return unavailable;
    const report=state=>review?continuity(invoke,review.session,state,pt):state;
    if(!result.stdout)return report(pt?'Git: sem alterações locais detetadas.':'Git: clean');
    if(!result.stdout.endsWith('\0'))return unavailable;
    let staged=0,unstaged=0,untracked=0,conflicts=0;
    for(const record of result.stdout.slice(0,-1).split('\0')){
      const xy=record.slice(0,2);
      if(record[2]!==' ' || record.length<4)return unavailable;
      if(xy==='??')untracked++;
      else if(['DD','AU','UD','UA','DU','AA','UU'].includes(xy))conflicts++;
      else if(/^[ MADT]{2}$/.test(xy) && xy!=='  '){
        if(xy[0]!==' ')staged++;
        if(xy[1]!==' ')unstaged++;
      }else return unavailable;
    }
    if(pt)return report('Git: no índice '+staged+' | fora do índice '+unstaged+' | novos sem seguimento '+untracked+' | conflitos '+conflicts);
    return report('Git: staged '+staged+' | unstaged '+unstaged+' | untracked '+untracked+' | conflicts '+conflicts);
  } catch { return unavailable; }
}

function localMinute(date){
  const pad=value=>String(value).padStart(2,'0');
  return date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate())+' '+
    pad(date.getHours())+':'+pad(date.getMinutes());
}

export function brief(projects,sources,{git=false,now=new Date(),language='en'}={}) {
  const pt=/^pt\b/i.test(language);
  const since=new Date(now);
  since.setDate(since.getDate()-1);
  since.setHours(0,0,0,0);
  if(!projects.length)return console.log(pt?'Sem projetos registados.':'No registered projects.');
  console.log((pt?'Resumo local | ':'Local brief | ')+localMinute(now));
  console.log((pt?'Decisões em notas editadas desde ':'Decisions in notes edited since ')+localMinute(since)+
    (pt?' | A data de edição pode diferir da data da decisão.':' | Edit time may differ from decision time.'));
  if(git)console.log(pt?'Git local | Sem comparação com o remoto.':'Local Git | Remote sync unchecked.');
  const command=git && executable('git');
  for(const project of projects){
    let data;
    try { data=sources(project); }
    catch {
      const id=typeof project.id==='string' && /^[a-z][a-z0-9-]{0,39}$/.test(project.id)?project.id+' | ':'';
      console.log(id+(pt?'Projeto indisponível.':'Project unavailable.'));
      continue;
    }
    console.log('\n'+project.id+' | wcai resume '+project.id);
    let skipped=0;
    function inspect(file){
      try {
        const name=path.basename(file);
        const st=safe(file);
        if(st?.isFile() && st.nlink===1 && st.size<=65536 && !sensitiveName(name) &&
           !blockedContext(name) && !/[\r\n\t\u2028\u2029]/.test(name)){
          const body=read(file);
          if(!blockedContext(body))return {body,name,mtime:st.mtime,source:path.basename(path.dirname(file))+'/'+name};
        }
      } catch { /* Continue with other readable notes. */ }
      skipped++;
    }
    const session=data.latest && inspect(data.latest);
    if(git)console.log(gitSummary(project.root,command,spawnSync,{session,pt}));
    const stamp=note=>(pt?'editado ':'edited ')+localMinute(note.mtime);
    if(session){
      const excerpt=session.body.replace(/^# Handoff · \[\[Project\]\]\s*/, '').trim().replace(/\s+/g,' ');
      console.log((pt?'Última sessão':'Latest session')+' ('+session.source+' | '+stamp(session)+'): '+excerpt.slice(0,300));
      if(!git)console.log((pt?'Atualidade por verificar. Use ':'Freshness unchecked. Use ')+'wcai brief '+project.id+' --git');
    }else if(data.latest)console.log(pt?'Última sessão omitida.':'Latest session withheld.');
    else console.log(pt?'Sem sessões guardadas.':'No saved sessions.');
    const tasks=[],decisions=[];
    let open=0,recent=0;
    const notes=data.files.slice(0,200).map(inspect).filter(Boolean).sort((a,b)=>b.mtime-a.mtime);
    for(const note of notes){
      for(const [index,line] of note.body.split(/\r?\n/).entries()){
        const task=line.match(/^\s*[-*+] \[ \]\s+(.+)/);
        const decision=note.mtime>=since && note.mtime<=now && line.match(/^\s*(?:decision|decisão):\s*(.+)/i);
        if(!task && !decision)continue;
        if(task)open++;else recent++;
        const group=task?tasks:decisions;
        if(group.length<10){
          const excerpt=(task||decision)[1].replace(/[\t\u2028\u2029]/g,' ').slice(0,240);
          group.push('  '+project.id+'/'+note.source+':'+(index+1)+' | '+stamp(note)+' | '+excerpt);
        }
      }
    }
    // Reserve five places per category, then reuse any empty places.
    const taskLimit=Math.min(open,10-Math.min(5,recent));
    function section(label,lines,total,limit){
      console.log(label+' ('+total+')');
      for(const line of lines.slice(0,limit))console.log(line);
      if(total>limit)console.log((pt?'  Outros resultados: ':'  Additional matches: ')+(total-limit));
    }
    section(pt?'Tarefas em aberto':'Open tasks',tasks,open,taskLimit);
    section(pt?'Decisões encontradas':'Decisions found',decisions,recent,10-taskLimit);
    if(!open && !recent)console.log(pt?'Sem correspondências nas notas analisadas.':'No matches in scanned notes.');
    skipped+=Math.max(0,data.files.length-200);
    if(skipped)console.log((pt?'Resumo parcial | Ficheiros omitidos: ':'Partial brief | Files skipped: ')+skipped);
  }
}

export async function sessionCommand(args, {pick, sessions, note, notes, text, read}) {
  const [action, ...rest] = args;
  if(action==='draft' && rest[0]==='--git'){
    if(rest.length!==1)throw Error('Use wcai session draft --git');
    const project=pick();
    const report=gitReport(project.root,executable('git'),spawnSync,{});
    if(!report.hash)throw Error('No verified Git HEAD. Review the repository before drafting.');
    console.log('Draft only. Review and edit before using wcai session save.');
    return console.log(project.id+' commit '+report.hash+'.'+report.version+' '+report.state+
      '. Validation unverified. Add decisions, blockers, next approved task and pending approvals.');
  }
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
