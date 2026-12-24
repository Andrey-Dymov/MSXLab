import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeBasicText, runApplicationBasic } from '../../src/experiments/application-basic/runtime.mjs';
import { cases } from '../fixtures/tokenized-basic/synthetic.mjs';

const bytes = text => new TextEncoder().encode(text);
test('loads text BASIC with CRLF, LF, CR and optional DOS EOF', () => {
  const text = '10 PRINT 1+1\r20 END\r\x1a';
  assert.equal(decodeBasicText(bytes(text)), '10 PRINT 1+1\r20 END\r');
  assert.equal(runApplicationBasic(decodeBasicText(bytes(text))), ' 2 \n');
});
test('rejects binary BASIC, NUL, extended characters and large files', () => {
  assert.throws(() => decodeBasicText(Uint8Array.of(0xff, 0x11)), /бинарный/);
  assert.throws(() => decodeBasicText(Uint8Array.of(0)), /бинарный/);
  assert.equal(decodeBasicText(Uint8Array.of(0xe9)), 'И');
  assert.throws(() => decodeBasicText(new Uint8Array(1024 * 1024 + 1)), /1 МБ/);
});
test('opens and runs a supported tokenized BASIC file', () => {
  const file = cases.find(item => item.name === 'print-small');
  assert.equal(decodeBasicText(file.bytes), '10 PRINT 1+1\n20 END\n');
  assert.equal(runApplicationBasic(decodeBasicText(file.bytes)), ' 2 \n');
});
test('passes an injected input line to a running numbered program', () => {
  let requests = 0;
  const output = runApplicationBasic('10 INPUT "NAME";A$\n20 PRINT A$\n30 END', {
    readLine() { requests++; return 'ALICE'; },
  });
  assert.equal(requests, 1);
  assert.match(output, /NAME\? ALICE/);
});
test('input cancellation can stop execution instead of treating it as data', () => {
  assert.throws(() => runApplicationBasic('10 INPUT A$\n20 PRINT A$\n30 END', {
    readLine() { throw new Error('Ввод отменён'); },
  }), /Ввод отменён/);
});

test('loads the reference example without silently substituting data', async () => {
  const { loadCrazyJump } = await import('../../src/experiments/application-basic/runtime.mjs');
  const program = '10 PRINT "TEST"\n';
  assert.equal(await loadCrazyJump(async () => ({ ok: true, arrayBuffer: async () => bytes(program) })), program);
  await assert.rejects(loadCrazyJump(async () => ({ ok: false })), /не найден/);
});
