import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {inside} from './projects.js';
import {safe,read,json,save,dir,withLock} from './storage.js';
import {sensitiveName,blockedContext} from './redaction.js';

const validId = id => typeof id === 'string' && /^[a-z][a-z0-9-]{0,39}$/.test(id);
const digest = value => createHash('sha256').update(value).digest('hex');
const usage = 'Use wcai reference add ID FILE | list | remove ID';

export function documentOption(args,i,items) {
  const option = args[i];
  if (!['--ref','--attach'].includes(option)) return false;
  const value = args[i+1];
  if (!value || value.startsWith('--') || (option === '--ref' && !validId(value))) {
    throw Error('Expected --ref ID or --attach FILE.');
  }
  if (items.length >= 4) throw Error('Select at most four documents.');
  items.push({option,value});
  return true;
}

function relativePath(input) {
  if (typeof input !== 'string' || input.length > 512 || /[:\x00-\x1f]/.test(input) ||
      blockedContext(input) || !/\.(md|txt)$/i.test(input)) throw Error('Choose a project-relative Markdown or text file.');
  const parts = input.replaceAll('\\','/').replace(/^\.\//,'').split('/');
  if (parts.some(part=>!part || /^\.|[. ]$|private|personal/i.test(part) || sensitiveName(part) ||
      /^(imports|node_modules|vendor|whitecastleworkspaces)$/i.test(part) ||
      /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part))) throw Error('Unsafe document path.');
  return parts.join('/');
}

function readDocument({project,registry},relative) {
  const root = project.root;
  const projects = json(registry,[]);
  if (!projects.some(p=>p.id === project.id && p.root === root) || !safe(root)?.isDirectory()) {
    throw Error('Project registration changed.');
  }
  const file = path.join(root,relative);
  if (!inside(root,file) || projects.some(p=>p.id !== project.id && inside(root,p.root) && inside(p.root,file))) {
    throw Error('Document belongs to another project.');
  }
  const stat = safe(file);
  if (!stat?.isFile() || stat.nlink !== 1 || stat.size > 256*1024) {
    throw Error('Document missing, linked or larger than 256 KiB.');
  }
  const body = read(file);
  if (!body.trim() || blockedContext(body)) throw Error('Document empty or blocked by privacy checks.');
  return body;
}

function store({project,state}) {
  const folder = path.join(state,'references');
  const file = path.join(folder,project.id+'.json');
  function load() {
    const records = json(file,[]);
    if (!Array.isArray(records) || records.some(r=>!validId(r?.id) || relativePath(r.file) !== r.file ||
        typeof r.revision !== 'string' || typeof r.hash !== 'string' || !/^[a-f0-9]{64}$/.test(r.hash)) ||
        new Set(records.map(r=>r.id)).size !== records.length) throw Error('Invalid reference registry.');
    return records;
  }
  return {folder,file,load};
}

export function referenceCommand(args,scope) {
  const [action,id,input] = args;
  const {folder,file,load} = store(scope);
  if (action === 'list' && args.length === 1) {
    const records = load();
    if (!records.length) return console.log('No saved references.');
    for (const record of records) {
      let status = 'unavailable';
      try { status = digest(readDocument(scope,record.file)) === record.hash ? 'current' : 'changed'; }
      catch { /* Missing and blocked files remain removable. */ }
      console.log(record.id,'|',record.file,'|',status);
    }
    return;
  }
  if (!validId(id) || !(action === 'remove' && args.length === 2 || action === 'add' && args.length === 3)) {
    throw Error(usage);
  }
  dir(scope.state);
  withLock(folder,scope.project.id,()=>{
    const records = load();
    const existing = records.find(r=>r.id === id);
    if (action === 'remove') {
      if (!existing) throw Error('Unknown reference.');
      save(file,records.filter(r=>r.id !== id));
      console.log('Removed reference',id);
    } else {
      if (existing) throw Error('Reference already exists. Remove it before replacing it.');
      const relative = relativePath(input);
      const hash = digest(readDocument(scope,relative));
      save(file,[...records,{id,file:relative,hash,revision:randomUUID()}]);
      console.log('Saved reference',id,'|',relative);
    }
  });
}

const words = text => new Set(text.normalize('NFD').toLowerCase().replace(/\p{M}/gu,'').match(/[\p{L}\p{N}]+/gu));

// Keep contiguous text and line provenance. Split long paragraphs without splitting code points.
function excerpt(body,query) {
  const terms = words(query);
  let best,part = '',start = 1,end = 1;
  function flush() {
    if (!part.trim()) return;
    const score = [...words(part)].filter(word=>terms.has(word)).length;
    if (!best || score > best.score) best = {value:part.trim(),start,end,score};
    part = '';
  }
  for (const [i,line] of body.split(/\r\n?|\n/).entries()) {
    if (!line.trim()) { flush(); continue; }
    for (const chunk of line.match(/.{1,600}/gsu)) {
      if (part.length + chunk.length + 1 > 600) flush();
      if (!part) start = i+1;
      part += (part ? '\n' : '')+chunk;
      end = i+1;
    }
  }
  flush();
  return best;
}

export function selectDocuments(scope,items,query) {
  const paths = new Set();
  const {load} = store(scope);
  return items.map(({option,value},index)=>{
    const named = option === '--ref';
    const ref = named && load().find(r=>r.id === value);
    if (named && !ref) throw Error('Unknown or revoked reference.');
    const file = relativePath(named ? ref.file : value);
    const key = process.platform === 'win32' ? file.toLowerCase() : file;
    if (paths.has(key)) throw Error('Duplicate document.');
    paths.add(key);
    const body = readDocument(scope,file);
    const hash = digest(body);
    if (ref && ref.hash !== hash) throw Error('Reference changed. Review, remove and add it again.');
    const part = excerpt(body,query);
    const source = 'document '+(index+1)+' lines '+part.start+'-'+part.end;
    const label = source+' | '+(named ? value+' | ' : '')+file+
      (part.score ? ' | matching terms '+part.score : ' | first passage, no matching terms');
    return {source,label,value:part.value,verify(){
      if (named && !load().some(r=>r.id === value && r.revision === ref.revision &&
          r.file === file && r.hash === hash)) throw Error('Reference revoked. Request cancelled.');
      if (digest(readDocument(scope,file)) !== hash) throw Error('Document changed. Request cancelled.');
    }};
  });
}
