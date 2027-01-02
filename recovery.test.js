import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fixture} from './fixtures.js';

test('manual recovery moves reviewed legacy Markdown across profiles and providers without overwriting',t=>{
  const source=fixture(t),target=fixture(t);
  source.provider('claude');
  source.run('configure','--integrations','git,claude');
  source.run('init','demo');
  source.run('switch','claude');
  assert.equal(JSON.parse(source.run('ask','review')).id,'claude');
  for(const name of ['Notas','Sessoes'])fs.mkdirSync(path.join(source.vault,name));
  source.run('memory','global','SourcePersonalMarker');
  source.run('memory','add','Decision: preserve export order');
  source.run('session','save','Reviewed café export handoff');
  const backup=path.join(source.home,'backup');
  fs.mkdirSync(backup);
  source.run('preferences','export',path.join(backup,'portable.json'),'language,integrations');
  const selected=[];
  for(const [old,current] of [['Notas','Notes'],['Sessoes','Sessions']]){
    const files=fs.readdirSync(path.join(source.vault,old)).filter(name=>name.endsWith('.md'));
    assert.equal(files.length,1);
    const relative=path.join(current,files[0]);
    fs.mkdirSync(path.join(backup,current));
    fs.copyFileSync(path.join(source.vault,old,files[0]),path.join(backup,relative),fs.constants.COPYFILE_EXCL);
    selected.push(relative);
  }
  const received=path.join(target.home,'received');
  for(const name of ['portable.json',...selected]){
    const file=path.join(received,name);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    const bytes=fs.readFileSync(path.join(backup,name));
    fs.writeFileSync(file,bytes,{flag:'wx'});
    assert.deepEqual(fs.readFileSync(file),bytes);
  }
  target.run('configure','--language','en');
  target.run('memory','global','TargetPersonalMarker');
  target.invoke(['preferences','import',path.join(received,'portable.json')],{tty:true,input:'yes\n'});
  const profile=JSON.parse(fs.readFileSync(path.join(target.home,'.whitecastle-ai','profile.json')));
  assert.equal(profile.language,'pt-PT');
  assert.deepEqual(profile.integrations,['git','claude']);
  assert.notEqual(profile.provider,'claude');
  target.run('init','demo');
  const registry=target.run('projects');
  assert.ok(registry.includes(target.project) && !registry.includes(source.project));
  const restore=relative=>{
    const file=path.join(target.vault,relative);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file,fs.readFileSync(path.join(received,relative)),{flag:'wx'});
    assert.deepEqual(fs.readFileSync(file),fs.readFileSync(path.join(backup,relative)));
  };
  restore(selected[0]);
  // Resume a partial transfer. Keep both versions of a conflicting file.
  const note=path.join(target.vault,selected[0]);
  fs.appendFileSync(note,'Local revision\n');
  assert.throws(()=>restore(selected[0]),{code:'EEXIST'});
  assert.match(fs.readFileSync(note,'utf8'),/Local revision/);
  assert.doesNotMatch(fs.readFileSync(path.join(received,selected[0]),'utf8'),/Local revision/);
  restore(selected[1]);
  assert.match(target.run('memory','search','export'),/preserve export order/);
  assert.match(target.run('session','resume'),/Reviewed café export handoff/);
  const personal=target.run('memory','search','PersonalMarker');
  assert.match(personal,/TargetPersonalMarker/);
  assert.doesNotMatch(personal,/SourcePersonalMarker/);
  target.provider('codex');
  target.run('switch','codex');
  const preview=target.run('context','preview','export');
  assert.match(preview,/Reviewed café export handoff/);
  assert.doesNotMatch(preview,/PersonalMarker/);
  const request=JSON.parse(target.run('ask','--share-context','export'));
  assert.equal(request.id,'codex');
  assert.equal(request.input,preview+'\nUser request:\nexport');
});
