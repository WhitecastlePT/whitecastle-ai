import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inspectTool, inspectTools, locate, available } from './diagnostics.js';
import { testEnv } from './fixtures.js';
import { executable } from './execution.js';

const windows = {skip:process.platform !== 'win32'};

test('one scan per batch and fresh results after PATH or filesystem changes', t => {
  const {bin,aliases} = fixture(t);
  const manager = path.join(bin,process.platform === 'win32' ? 'npm.exe' : 'npm');
  const probe = t.mock.method(fs,'lstatSync');
  assert.equal(inspectTools(['npm','npm','git']).get('npm').detected,undefined);
  assert.equal(probe.mock.calls.filter(call => call.arguments[0] === manager).length,1);
  fs.writeFileSync(manager,'fixture',{mode:0o700});
  assert.deepEqual(inspectTools(['npm','git']).get('npm').command,[manager]);
  process.env.PATH = aliases;
  assert.equal(locate('npm'),undefined);
  process.env.PATH = bin;
  assert.equal(locate('npm'),manager);
  fs.unlinkSync(manager);
  assert.equal(locate('npm'),undefined);
});

function fixture(t) {
  // Windows runners can expose TEMP through a short (8.3) path. The alias
  // test needs a canonical WindowsApps directory to model a trusted launcher.
  const home = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()),'wcai alias á '));
  const bin = path.join(home,'mock bin');
  const aliases = path.join(home,'Microsoft','WindowsApps');
  fs.mkdirSync(bin);
  fs.mkdirSync(aliases,{recursive:true});
  const env = {...testEnv(home,bin),PATHEXT:'.EXE;.CMD'};
  for (const [key,value] of Object.entries(env)) {
    const previous = process.env[key];
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
    process.env[key] = value;
  }
  t.after(() => fs.rmSync(home,{recursive:true,force:true}));
  return {home,bin,aliases};
}

test('Windows uses the App Execution Alias without following its protected target', windows, t => {
  const {aliases} = fixture(t);
  const file = path.join(aliases,'winget.exe');
  const python = path.join(aliases,'python.exe');
  fs.writeFileSync(file,'');
  fs.writeFileSync(python,'');
  // Model libuv's AppExecLink metadata without developer mode or a real package.
  const lstat = fs.lstatSync;
  t.mock.method(fs,'lstatSync',(name,...args) => name === file || name === python ?
    {isSymbolicLink:() => true, isFile:() => false, size:99} : lstat(name,...args));
  const stat = fs.statSync;
  t.mock.method(fs,'statSync',(name,...args) => {
    if (name === file) throw Object.assign(Error('Protected package'),{code:'EACCES'});
    return stat(name,...args);
  });
  let target = 'C:\\Program Files\\WindowsApps\\Microsoft.DesktopAppInstaller_test\\winget.exe';
  t.mock.method(fs,'readlinkSync',() => target);
  assert.deepEqual(executable('winget'),[file]);
  process.env.PATH = '  "' + aliases + '\\"  ';
  assert.deepEqual(executable('winget'),[file]);
  target = path.join(process.cwd(),'winget.exe');
  assert.equal(locate('winget'),undefined);
  target = 'C:\\Program Files\\WindowsApps\\Microsoft.DesktopAppInstaller_test\\AppInstallerPythonRedirector.exe';
  assert.equal(locate('python'),undefined);
  target = 'C:\\Program Files\\WindowsApps\\PythonSoftwareFoundation.Python_test\\python.exe';
  assert.equal(locate('python'),python);
});

test('Windows finds known WinGet locations before PATH refresh and keeps lookup scoped', windows, t => {
  const {home,bin} = fixture(t);
  for (const [id,dir] of [
    ['ollama',path.join(home,'Programs','Ollama')],
    ['python',path.join(home,'Programs','Python','Python313')],
    ['docker',path.join(home,'Program Files','Docker','Docker','resources','bin')]
  ]) {
    fs.mkdirSync(dir,{recursive:true});
    const file = path.join(dir,id+'.exe');
    fs.writeFileSync(file,'fixture');
    fs.writeFileSync(path.join(dir,'git.exe'),'unrelated');
    const found = inspectTools([id,'git']);
    assert.deepEqual(found.get(id).command,[file]);
    assert.equal(found.get('git').detected,undefined);
    const preferred = path.join(bin,id+'.exe');
    fs.writeFileSync(preferred,'fixture');
    assert.deepEqual(executable(id),[preferred]);
  }
});

test('Windows resolves the Gemini npm bundle without executing the shim', windows, t => {
  const {bin} = fixture(t);
  const shim = path.join(bin,'gemini.cmd');
  fs.writeFileSync(shim,'@exit /b 44');
  assert.deepEqual(inspectTool('gemini'),{detected:shim});
  const entry = path.join(bin,'node_modules','@google','gemini-cli','bundle','gemini.js');
  fs.mkdirSync(path.dirname(entry),{recursive:true});
  fs.writeFileSync(entry,'throw Error("must not execute")');
  assert.deepEqual(executable('gemini'),[process.execPath,entry]);
});

test('Windows respects PATHEXT and never interprets arbitrary scripts', windows, t => {
  const {bin} = fixture(t);
  const file = path.join(bin,'winget');
  for (const suffix of ['.cmd','.exe','.com','.custom']) fs.writeFileSync(file+suffix,'synthetic');
  process.env.PATH = ';.;C:relative;\\relative;"' + bin + '"';
  process.env.PATHEXT = '.CUSTOM;.CMD;..\\escape';
  assert.equal(locate('winget'),file+'.custom');
  assert.equal(available('winget'),false);
  process.env.PATHEXT = ' .CMD ;.cOm;.EXE;.com';
  assert.deepEqual(executable('winget'),[file+'.com']);
  process.env.PATHEXT = '.exe;.COM';
  assert.deepEqual(executable('winget'),[file+'.exe']);
  process.env.PATHEXT = '.cmd';
  assert.deepEqual(inspectTool('winget'),{detected:file+'.cmd'});
});
