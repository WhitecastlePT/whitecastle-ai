import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {testEnv} from './fixtures.js';
import {compareRelease} from './updates.js';
import {packageVersions,updateRecipe,toolPreview} from './tool-updates.js';
import {dependencies} from './install.js';

const release = {tag_name:'v0.10.0',draft:false,prerelease:false};

test('tool update queries use fixed metadata commands and platform package IDs', () => {
  for (const platform of ['win32','linux']) {
    assert.deepEqual(updateRecipe('codex',platform).queries,[
      ['ls','--global','--depth=0','--json','--ignore-scripts','@openai/codex'],
      ['view','--json','--ignore-scripts','--registry=https://registry.npmjs.org/','@openai/codex','name','version']
    ]);
    assert.equal(updateRecipe('other',platform),undefined);
  }
  assert.deepEqual(updateRecipe('git','win32').queries,[
    ['list','--id','Git.Git','--exact','--source','winget','--disable-interactivity']
  ]);
  assert.deepEqual(updateRecipe('docker','linux').queries,[['policy','docker.io']]);
  assert.deepEqual(updateRecipe('ollama','linux').queries,[['info','--formula','--json=v2','ollama']]);
  assert.deepEqual(updateRecipe('obsidian','linux').queries,[
    ['info','--user','--show-origin','md.obsidian.Obsidian'],
    ['info','--user','--show-commit','md.obsidian.Obsidian'],
    ['remote-info','--user','--show-commit','flathub','md.obsidian.Obsidian']
  ]);
});

test('WinGet uses one exact package row and distinguishes a missing update column', () => {
  const check = text => packageVersions(updateRecipe('docker','win32'),[text]);
  const row = 'Docker Desktop  Docker.DockerDesktop  4.9.0';
  assert.deepEqual(check('Nome  Id  Versão  Disponível  Origem\r\n'+row+' 4.12.0 winget\r\n'),
    {installed:'4.9.0',available:'4.12.0',status:'update available'});
  assert.deepEqual(check(row+' winget'),{installed:'4.9.0',status:'no update listed'});
  assert.equal(check(row+' 4.9.0.0').status,'current');
  for (const text of [row+'\n'+row,row+' 4.11.0-beta',row+' other',row.replace('Desktop  4','DesktopX  4'),
      row+' 4.13.0 private-data',row.replace('4.9.0','Unknown')]) assert.equal(check(text),undefined);
});

test('APT comparison handles epochs, revisions and prereleases using local policy', () => {
  const check = (installed,candidate,id='git') => packageVersions(updateRecipe('git','linux'),
    [id+':\n  Installed: '+installed+'\n  Candidate: '+candidate+'\n  Version table:\n']);
  for (const [left,right] of [['1.2~rc1','1.2'],['2.0-2','2.0-10'],['9.1','1:1.0'],
    ['2.34.1-1ubuntu1.9','2.34.1-1ubuntu1.10'],['1.1a','1.1+ds']]) {
    assert.equal(check(left,right).status,'update available');
    assert.equal(check(right,left).status,'installed newer');
  }
  assert.equal(check('1.0','1.0-0').status,'current');
  assert.equal(check('1.2','(none)'),undefined);
  assert.equal(check('1.2','2.0','other'),undefined);
});

test('npm and Homebrew require consistent installed records and candidates', () => {
  const npm = updateRecipe('gemini','linux');
  const {name} = npm;
  const installed = overrides => JSON.stringify({dependencies:{[name]:{version:'1.0.0',...overrides}}});
  const latest = JSON.stringify({name,version:'1.1.0'});
  for (const local of ['{}','invalid',installed({link:true}),installed({missing:true}),installed({invalid:true})]) {
    assert.equal(packageVersions(npm,[local,latest]),undefined);
  }
  assert.equal(packageVersions(npm,[installed(),latest.replace(name,'other')]),undefined);
  assert.equal(packageVersions(npm,[installed({version:'1.1.0'}),latest]).status,'current');
  const brew = updateRecipe('ollama','linux');
  const formula = {name:'ollama',installed:[{version:'1.0.0'}],versions:{stable:'1.1.0'},outdated:true};
  const check = overrides => packageVersions(brew,[JSON.stringify({formulae:[{...formula,...overrides}]})]);
  assert.equal(check().status,'update available');
  for (const overrides of [{pinned:true},{outdated:false},{installed:[]},{name:'other'}]) {
    assert.equal(check(overrides),undefined);
  }
});

test('Flatpak revisions have identity but no assumed upgrade order', () => {
  const recipe = updateRecipe('obsidian','linux');
  const a = 'a'.repeat(64), b = 'b'.repeat(64);
  assert.equal(packageVersions(recipe,['flathub',a,a]).status,'current revision');
  assert.match(packageVersions(recipe,['flathub',a,b]).status,/review manually/);
  assert.equal(packageVersions(recipe,['flathub',a,'private']),undefined);
  assert.equal(packageVersions(recipe,['other',a,b]),undefined);
  const preview = toolPreview({...recipe,id:'obsidian'},packageVersions(recipe,['flathub',a,b])).join('\n');
  assert.ok(preview.includes(a) && preview.includes(b));
  assert.match(preview,/Flathub.*md\.obsidian\.Obsidian/);
  assert.match(preview,/Upgrade direction is unknown/);
  assert.match(preview,/back up vaults/);
  assert.doesNotMatch(preview,/update available|undefined/);
});

test('tool previews cover every package and never recommend a downgrade or an unknown change', () => {
  for (const platform of ['linux','win32']) for (const id of dependencies) {
    const item = {...updateRecipe(id,platform),id};
    const preview = result => toolPreview(item,result).join('\n');
    assert.match(preview(undefined),/No change proposed/);
    for (const status of ['current','installed newer','no update listed','current revision']) {
      assert.match(preview({status}),/No upgrade proposed/);
      assert.doesNotMatch(preview({status}),/Impact|Recovery/);
    }
    if (item.manager === 'flatpak') continue;
    const details = preview({status:'update available',installed:'1.0.0',available:'2.0.0'});
    assert.match(details,/Source .*Impact .*Recovery .*1\.0\.0/s);
    assert.ok(details.includes(item.name));
    assert.doesNotMatch(details,/undefined/);
    if (id === 'docker') assert.match(details,/running containers/);
    if (['brew','apt-cache'].includes(item.manager)) assert.match(details,/dependencies/);
  }
});

test('WCAI update comparisons respect numeric ordering and development versions', () => {
  for (const [current,status] of [
    ['0.9.9','update available'],['0.10.0-dev.0','update available'],
    ['0.10.0','current'],['0.11.0-dev.1','ahead of latest stable'],['1.0.0','ahead of latest stable']
  ]) assert.deepEqual(compareRelease(current,release),{latest:'0.10.0',status});
  for (const invalid of [null,{}, {draft:true},{prerelease:true},{tag_name:'v1.0.0-rc.1'},
    {tag_name:'v01.0.0'},{tag_name:'v1.0.0\nuntrusted'},{tag_name:1}]) {
    const data = invalid && Object.keys(invalid).length ? {...release,...invalid} : invalid;
    assert.throws(()=>compareRelease('0.6.0',data),/Invalid stable/);
  }
});

test('update check uses one approved anonymous request and never reads the profile or applies packages', t => {
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'wcai update '));
  t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
  const hook=path.join(home,'offline.mjs');
  const calls=path.join(home,'calls');
  fs.writeFileSync(hook,[
    'import fs from "node:fs";',
    'for (const stream of [process.stdin,process.stdout,process.stderr]) stream.isTTY=process.env.TTY==="yes";',
    'globalThis.fetch=async (url,options)=>{',
    ' fs.appendFileSync("calls",JSON.stringify({url,...options})+"\\n");',
    ' if(process.env.REPLY==="error")throw Error("private-error");',
    ' if(process.env.REPLY==="large")return new Response(" ".repeat(262145)+process.env.DATA);',
    ' if(process.env.REPLY==="invalid")return new Response("private-body");',
    ' return new Response(process.env.DATA,{status:Number(process.env.REPLY)});',
    '};'
  ].join('\n'));
  const env={...testEnv(home),CI:'',TTY:'yes',REPLY:'200',DATA:JSON.stringify(release)};
  function invoke(input,code=1,flags=['--check']) {
    const result=spawnSync(process.execPath,['--import',pathToFileURL(hook).href,
      path.resolve('cli.js'),'update',...flags],{env,input,cwd:home,encoding:'utf8',timeout:8000});
    assert.equal(result.status,code,result.stderr);
    return result;
  }
  for(const flags of [[],['--apply'],['--check','--apply'],['--check','other']]) invoke('y\n',1,flags);
  for(const flags of [['--preview','--apply'],['--preview','--check'],['--preview','git','--apply']]) {
    invoke('y\n',1,flags);
  }
  assert.match(invoke('n\n',1,['--preview']).stderr,/No request sent/);
  for(const input of ['','\n','n\n','no\n']) assert.match(invoke(input).stderr,/No request sent/);
  env.CI='true';
  invoke('y\n');
  env.CI='';
  env.TTY='no';
  invoke('y\n');
  invoke('y\n',1,['--preview']);
  assert.ok(!fs.existsSync(calls));
  env.TTY='yes';
  const ok=invoke('yes\n',0);
  assert.match(ok.stdout,/Latest stable WCAI: 0\.10\.0/);
  const request=JSON.parse(fs.readFileSync(calls,'utf8'));
  assert.equal(request.url,'https://api.github.com/repos/WhitecastlePT/whitecastle-ai/releases/latest');
  assert.ok(ok.stderr.includes('GET '+request.url));
  assert.equal(request.redirect,'error');
  assert.equal(request.credentials,'omit');
  assert.equal(request.body,undefined);
  assert.deepEqual(Object.keys(request.headers).sort(),['Accept','User-Agent']);
  assert.doesNotMatch(ok.stdout,/Impact|Recovery/);
  const {version}=JSON.parse(fs.readFileSync('package.json','utf8'));
  const futureTag='v'+(Number(version.split('.')[0])+1)+'.0.0';
  env.DATA=JSON.stringify({...release,tag_name:futureTag,html_url:'private-url',body:'private-body'});
  const preview=invoke('y\n',0,['--preview']);
  assert.ok(preview.stdout.includes('https://github.com/WhitecastlePT/whitecastle-ai/releases/tag/'+futureTag));
  assert.match(preview.stdout,/Impact .*all projects/);
  assert.match(preview.stdout,/profile, project registry and vaults/);
  assert.match(preview.stdout,/Recovery .*wcai status/);
  assert.doesNotMatch(preview.stdout+preview.stderr,/private-/);
  const sent=fs.readFileSync(calls,'utf8').trim().split('\n').map(line=>JSON.parse(line));
  assert.deepEqual(sent,[request,request]);
  env.DATA=JSON.stringify({...release,tag_name:'v0.1.0'});
  const ahead=invoke('y\n',0,['--preview']);
  assert.match(ahead.stdout,/No upgrade proposed/);
  assert.doesNotMatch(ahead.stdout,/Impact|Recovery/);
  env.DATA=JSON.stringify({...release,tag_name:'v0.10.0-private'});
  const invalid=invoke('y\n',1,['--preview']);
  assert.match(invalid.stderr,/Stable release unknown/);
  assert.doesNotMatch(invalid.stdout+invalid.stderr,/private|Impact|Recovery|releases\/tag/);
  env.DATA=JSON.stringify(release);
  for (const reply of ['403','404','error','invalid','large']) {
    env.REPLY=reply;
    const failure=invoke('y\n');
    assert.match(failure.stderr,/Stable release unknown/);
    assert.doesNotMatch(failure.stderr+failure.stdout,/private-|update available|ahead of latest/);
  }
  assert.deepEqual(fs.readdirSync(home).sort(),['calls','offline.mjs']);
});
