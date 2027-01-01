import test from 'node:test';
import assert from 'node:assert/strict';
import { blockedContext, containsCredential, sensitiveName } from './redaction.js';

test('shared credential checks cover assignments, prose and authentication headers', () => {
  for (const field of ['password','api_key','api-key','apiKey','API KEY','secret','token',
    'authorization','passwd','pwd','credential','private_key','private key','cookie']) {
    for (const value of [field + '=x', JSON.stringify({[field]:'x'}), field + "' : x"]) {
      assert.ok(containsCredential(value),field);
      assert.ok(blockedContext(value),field);
    }
    assert.equal(containsCredential('Review ' + field),false);
  }
  for (const field of ['password','api key','token','secret']) {
    assert.ok(containsCredential(field + ' is "sample-value"'));
    assert.ok(containsCredential(field + ' sample-value'));
    assert.equal(containsCredential(field + ' format'),false);
  }
  for (const [positive,negative] of [
    ['-----BEGIN RSA PRIVATE KEY-----','-----BEGIN PUBLIC KEY-----'],
    ['Bearer sample-0','Bearer demo'], ['Basic abcdef==','basic test'],
    ['https://demo:sample@host','https://demo@host'],
    ['eyJabcdefgh.demo.value','eyJabcdefgh.demo'],
    ['AIza'+'0'.repeat(35),'AIza'+'0'.repeat(34)]
  ]) {
    assert.ok(containsCredential(positive));
    assert.equal(containsCredential(negative),false);
  }
  for (const prefix of ['AKIA','ASIA']) {
    assert.ok(containsCredential(prefix + '0'.repeat(16)));
    assert.equal(containsCredential(prefix + '0'.repeat(15)),false);
  }
  for (const prefix of ['sk-','github_pat_','ghp_','gho_','ghu_','ghs_','ghr_',
    'xoxb-','xoxa-','xoxp-','xoxr-','xoxs-','glpat-']) {
    assert.ok(containsCredential(prefix + 'demo'));
    assert.equal(containsCredential(prefix),false);
  }
});

test('context blocks control characters and both consumers recognize sensitive filenames', () => {
  for (const char of ['\0','\x0b','\x1b','\x7f','\u009b','\u202e','\u2067','\ufffd']) {
    assert.ok(blockedContext('before' + char + 'after'));
  }
  assert.equal(blockedContext('São João\r\n\t東京'),false);
  for (const name of ['passwords.md','CREDENTIALS','secret','api_key','private-key',
    'token.txt','AUTH.json','id_rsa','id_ed25519','.env.dev','cert.pem','test.key','test.pfx']) {
    assert.ok(sensitiveName(name),name);
  }
  for (const name of ['authors.md','Project.md','notes','keyboard.md']) assert.ok(!sensitiveName(name));
});
