import test from 'node:test';
import assert from 'node:assert/strict';
import { buildContext } from './context.js';

test('context respects the maximum budget, exact file limit and stable ties', t => {
  const original = process.env.WCAI_CONTEXT_BYTES;
  t.after(() => {
    if (original === undefined) delete process.env.WCAI_CONTEXT_BYTES;
    else process.env.WCAI_CONTEXT_BYTES = original;
  });
  const notes = new Map([
    ['new.md','first'.padEnd(65536)],
    ['large.md','skip'.padEnd(65537)],
    ['long.md','é'.repeat(12000)],
    ['old.md','last']
  ]);
  const snapshot = () => buildContext({
    person:{language:'en',name:'Demo'}, project:{id:'demo'}, root:'vault',
    catalog:{agents:{},skills:{}}, stack:() => '', memory:[...notes.keys()],
    safe:file => notes.has(file) && {isFile:() => true,nlink:1,size:Buffer.byteLength(notes.get(file))},
    read:file => notes.get(file)
  });
  process.env.WCAI_CONTEXT_BYTES = '24000';
  const {preview,explain} = snapshot();
  assert.match(preview,/first[\s\S]+last/);
  assert.doesNotMatch(preview,/skip|é/);
  assert.match(explain,/memory · omitted \(over budget\)/);
  assert.ok(Buffer.byteLength(preview) <= 24000);
  for (const limit of ['8192.5','24001']) {
    process.env.WCAI_CONTEXT_BYTES = limit;
    assert.throws(snapshot,/integer/);
  }
});
