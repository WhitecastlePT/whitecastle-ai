import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {safe,read,dir,withLock} from './storage.js';
import {blockedContext,sensitiveName} from './redaction.js';

const hash = value => createHash('sha256').update(value).digest('hex');
const sourceId = (id,relative,digest,imported) =>
  hash(id+'\0'+(imported ? 'snapshot:'+digest : 'markdown:'+relative));
const usage = 'Use wcai index rebuild [--imports] or wcai index search|export [--imports] "terms"';

export function eligibleMarkdown(file) {
  const name = path.basename(file);
  if (/^\.|private|personal|[\r\n\t]/i.test(name) || sensitiveName(name) || blockedContext(name)) return;
  const stat = safe(file);
  if (!stat?.isFile() || stat.nlink !== 1 || stat.size > 65536) return;
  const body = read(file);
  if (body.trim() && !blockedContext(body)) return body;
}

// Keep separate provenance for every batch, even when the indexed text is identical.
function* files({folders,root,notes},imports) {
  for (const folder of folders) for (const file of notes(folder)) yield {file,imported:0};
  const base = path.join(root,'Imports');
  if (!imports || !safe(base)?.isDirectory()) return;
  for (const batch of fs.readdirSync(base).sort()) {
    if (!/^[a-f0-9]{16}$/.test(batch)) continue;
    for (const file of notes(path.join(base,batch))) {
      if (/^[a-f0-9]{64}\.md$/.test(path.basename(file))) yield {file,imported:1};
    }
  }
}

function build(db,scope,imports) {
  db.exec("CREATE VIRTUAL TABLE docs USING fts5(body, source UNINDEXED, digest UNINDEXED, imported UNINDEXED, tokenize='unicode61 remove_diacritics 2')");
  db.exec('CREATE TABLE origins(source TEXT, file TEXT, PRIMARY KEY(source,file))');
  const insert = db.prepare('INSERT INTO docs VALUES(?,?,?,?)');
  const origin = db.prepare('INSERT INTO origins VALUES(?,?)');
  const seen = new Set();
  let skipped = 0, duplicates = 0;
  db.exec('BEGIN');
  for (const {file,imported} of files(scope,imports)) {
    const body = eligibleMarkdown(file);
    if (!body) { skipped++; continue; }
    const relative = path.relative(scope.root,file).split(path.sep).join('/');
    const digest = hash(body);
    const source = sourceId(scope.id,relative,digest,imported);
    origin.run(source,relative);
    if (seen.has(source)) { duplicates++; continue; }
    insert.run(body,source,digest,imported);
    seen.add(source);
  }
  db.exec('COMMIT');
  return {count:seen.size,duplicates,skipped};
}

function rebuild(Database,scope,file,imports) {
  const temp = file+'.'+randomUUID();
  fs.closeSync(fs.openSync(temp,'wx',0o600));
  try {
    const db = new Database(temp);
    let result;
    try { result = build(db,scope,imports); }
    finally { db.close(); }
    fs.renameSync(temp,file);
    console.log(scope.id,'| indexed',result.count,'| duplicate snapshots',result.duplicates,'| skipped',result.skipped);
  } finally { fs.rmSync(temp,{force:true}); }
}

// Never use a database value as a filesystem path. Resolve against the live vault.
function search(db,scope,imports,query,markdown) {
  const current = new Map();
  for (const entry of files(scope,imports)) {
    current.set(path.relative(scope.root,entry.file).split(path.sep).join('/'),entry);
  }
  const origins = db.prepare('SELECT file FROM origins WHERE source=? ORDER BY file');
  const hits = db.prepare(
    "SELECT body,source,digest,imported,snippet(docs,0,'','',' … ',24) AS passage FROM docs "+
    'WHERE docs MATCH ? AND imported<=? ORDER BY rank,source LIMIT 100'
  );
  let count = 0, stale = false;
  for (const row of hits.iterate(query,Number(imports))) {
    const paths = [];
    for (const {file} of origins.all(row.source)) {
      const live = current.get(file);
      const body = live && eligibleMarkdown(live.file);
      if (!body || body !== row.body || live.imported !== row.imported ||
          hash(body) !== row.digest || sourceId(scope.id,file,row.digest,live.imported) !== row.source) {
        stale = true;
        continue;
      }
      paths.push(file);
    }
    if (!paths.length || blockedContext(row.passage)) continue;
    const kind = row.imported ? 'Untrusted snapshot' : 'Project Markdown';
    const excerpt = row.passage.replace(/\s+/gu,' ').trim().slice(0,600);
    if (markdown) console.log('## '+kind+'\n');
    const prefix = markdown ? '    ' : '';
    console.log(prefix+scope.id+' | '+row.source);
    for (const origin of paths) console.log(prefix+origin);
    console.log(prefix+excerpt+'\n');
    if (++count === 25) break;
  }
  if (stale) console.error('Skipped changed or missing sources. Rebuild the index.');
  if (!count) console.log('No matches.');
}

export async function projectIndex([action,...args],scope) {
  const imports = args[0] === '--imports';
  if (imports) args.shift();
  const text = args.join(' ');
  const terms = text.match(/[\p{L}\p{N}]+/gu) ?? [];
  if (action === 'rebuild' ? args.length : !['search','export'].includes(action) ||
      args.some(arg=>arg.startsWith('--')) || !terms.length || terms.length > 32 || text.length > 512) {
    throw Error(usage);
  }
  const folder = path.join(scope.state,'indexes');
  const file = path.join(folder,scope.id+'.sqlite');
  const stat = safe(file);
  if (stat && (!stat.isFile() || stat.nlink !== 1)) throw Error('Unsafe project index.');
  if (!stat && action !== 'rebuild') throw Error('Run wcai index rebuild in this project first.');
  let Database;
  try { ({DatabaseSync:Database} = await import('node:sqlite')); }
  catch { throw Error('Indexing requires Node.js with node:sqlite. Use wcai memory search instead.'); }
  if (action === 'rebuild') {
    dir(scope.state);
    return withLock(folder,scope.id,()=>rebuild(Database,scope,file,imports));
  }
  const db = new Database(file,{readOnly:true});
  try {
    db.exec('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF');
    search(db,scope,imports,terms.map(term=>'"'+term+'"').join(' AND '),action==='export');
  } finally { db.close(); }
}
