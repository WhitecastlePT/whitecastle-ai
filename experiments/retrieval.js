// Offline comparison on synthetic Markdown. No provider, network or user profile.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {testEnv} from '../fixtures.js';

const notes = {
  recovery:'Restore the database from the nightly backup before opening a project.',
  release:'Publish the signed build after the Windows checks pass.',
  storage:'Clear the disk cache when the drive runs out of space.',
  access:'Renew the expired login session in the native client.',
  language:'Change the response language in the local profile.',
  history:'Resume the previous conversation using the reviewed handoff.',
  service:'Restart the container engine before starting the local service.',
  network:'Set the proxy address for offline machines during configuration.',
  incidents:'Incident handbook. See [[recovery]] and [[service]].',
  delivery:'Shipment checklist. See [[release]] and [[storage]].',
  onboarding:'New teammate guide. See [[access]], [[language]] and [[history]].',
  hardware:'The disk drive in the backup server needs replacement.'
};

// Separate training text. No query labels or note IDs enter the vectors.
const corpus = [
  'restore database archive snapshot', 'recover database archive snapshot',
  'backup archive snapshot database', 'restore nightly copy archive',
  'publish build version distribution', 'deploy build version distribution',
  'clear disk drive space', 'free disk drive space', 'cache disk drive space',
  'renew login client authentication', 'refresh login client authentication',
  'conversation previous handoff dialogue', 'chat previous handoff dialogue',
  'restart container engine runtime', 'reboot container engine runtime',
  'proxy network gateway connection', 'address network gateway connection',
  'language response profile settings', 'locale response profile settings',
  'service runtime container engine', 'server hardware disk replacement'
];

// One relevant answer per positive case. Linked overview notes are navigation aids.
const cases = [
  ['literal','nightly backup','recovery'], ['literal','signed build','release'],
  ['literal','disk cache','storage'], ['literal','login session','access'],
  ['literal','response language','language'], ['literal','previous conversation','history'],
  ['paraphrase','recover database','recovery'], ['paraphrase','deploy version','release'],
  ['paraphrase','free space','storage'], ['paraphrase','refresh authentication','access'],
  ['paraphrase','chat handoff','history'], ['paraphrase','reboot runtime','service'],
  ['linked','incident handbook','recovery'], ['linked','shipment checklist','release'],
  ['linked','teammate guide','language'],
  ['partial vocabulary','backup restoration','recovery'], ['partial vocabulary','login timeout','access'],
  ['untranslated','recuperar cópia','recovery'], ['untranslated','retomar conversa','history'],
  ['absent','printer queue',null], ['absent','database licensing',null],
  ['absent','hardware invoice',null], ['absent','network pricing',null],
  ['absent','database authentication',null], ['absent','network backup',null]
];

const words = text => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const vectors = new Map();
for (const sentence of corpus) {
  const terms = new Set(words(sentence));
  for (const word of terms) {
    if (!vectors.has(word)) vectors.set(word,new Map());
    const vector = vectors.get(word);
    for (const context of terms) if (context !== word) {
      vector.set(context,(vector.get(context) ?? 0)+1);
    }
  }
}

function embed(text) {
  const sum = new Map();
  for (const word of words(text)) for (const [key,count] of vectors.get(word) ?? []) {
    sum.set(key,(sum.get(key) ?? 0)+count);
  }
  const length = Math.hypot(...sum.values());
  for (const [key,count] of sum) sum.set(key,count/length);
  return sum;
}

const documents = Object.entries(notes).map(([id,body])=>[id,embed(body)]);
function nearest(text) {
  const query = embed(text);
  return documents.map(([id,document])=>{
    let score = 0;
    for (const [key,value] of query) score += value*(document.get(key) ?? 0);
    return {id,score};
  }).filter(item=>item.score >= 0.5).sort((a,b)=>b.score-a.score).map(item=>item.id);
}

function expand(seeds) {
  const hits = new Set(seeds);
  for (const seed of seeds) for (const [,id] of notes[seed].matchAll(/\[\[([a-z]+)\]\]/g)) {
    if (Object.hasOwn(notes,id)) hits.add(id);
  }
  return [...hits];
}

const home = fs.mkdtempSync(path.join(os.tmpdir(),'wcai-retrieval-'));
try {
  const cwd = path.join(home,'project');
  fs.mkdirSync(cwd);
  const cli = fileURLToPath(new URL('../cli.js',import.meta.url));
  const run = (...args) => execFileSync(process.execPath,[cli,...args],
    {cwd,env:testEnv(home),encoding:'utf8',timeout:15000});
  run('setup','--non-interactive','--name','Demo','--language','en');
  run('init','sample');
  const vault = path.join(home,'WhitecastleWorkspaces','sample');
  // Keep the experiment corpus independent of changes to the vault templates.
  for (const file of fs.readdirSync(vault)) {
    if (file.endsWith('.md')) fs.unlinkSync(path.join(vault,file));
  }
  const folder = path.join(vault,'Notes');
  fs.mkdirSync(folder,{recursive:true});
  for (const [id,body] of Object.entries(notes)) fs.writeFileSync(path.join(folder,id+'.md'),body);
  const summary = run('index','rebuild');
  assert.ok(summary.includes('indexed '+Object.keys(notes).length+' |'),summary);
  const results = [];
  for (const [group,query,target] of cases) {
    const output = run('index','search',query);
    const hits = [...output.matchAll(/^Notes\/([a-z]+)\.md\r?$/gm)].map(match=>match[1]);
    assert.ok(hits.length || output.includes('No matches.'),output);
    const fallback = hits.length ? hits : nearest(query);
    const covered = words(query).every(word=>vectors.has(word));
    const rankings = {fts:hits,links:expand(hits),vectors:fallback,combined:expand(fallback),
      strict:expand(covered ? fallback : hits)};
    results.push({group,query,target,rankings});
  }
  const positives = results.filter(r=>r.target);
  const negatives = results.filter(r=>!r.target);
  const fraction = (rows,accept) => rows.filter(accept).length+'/'+rows.length;
  for (const method of Object.keys(results[0].rankings)) {
    const found = (r,k) => r.rankings[method].slice(0,k).includes(r.target);
    const groups = [...new Set(positives.map(r=>r.group))];
    console.log(method,{
      top1:fraction(positives,r=>found(r,1)),top3:fraction(positives,r=>found(r,3)),
      falsePositives:fraction(negatives,r=>r.rankings[method].length>0),
      ...Object.fromEntries(groups.map(group=>[group,fraction(positives.filter(r=>r.group===group),r=>found(r,3))]))
    });
  }
  if (process.argv.includes('--details')) for (const {query,target,rankings} of results) {
    console.log(query,'| expected',target,'|',JSON.stringify(rankings));
  }
} finally {
  fs.rmSync(home,{recursive:true,force:true});
}
