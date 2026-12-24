import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeMsxTokenizedLine} from '../../src/experiments/application-basic/msx-tokenized-line.mjs';

const decode = bytes => decodeMsxTokenizedLine(Uint8Array.from(bytes));
test('decodes MSX keyword and compact numeric tokens', () => {
  assert.equal(decode([0x91,0x20,0x12,0xf1,0x12]),'PRINT 1+1');
  assert.equal(decode([0x91,0x20,0x1c,0x00,0x01]),'PRINT 256');
  assert.equal(decode([0x89,0x20,0x0e,0x14,0]),'GOTO 20');
  assert.equal(decode([0x91,0x20,0x0c,0x00,0x18]),'PRINT &H1800');
});
test('does not interpret high bytes as tokens inside quotes or REM', () => {
  assert.equal(decode([0x91,0x20,34,0x91,34]),'PRINT "'+new TextDecoder('koi8-r').decode(Uint8Array.of(0x91))+'"');
  assert.equal(decode([0x8f,0x20,0x91]),'REM '+new TextDecoder('koi8-r').decode(Uint8Array.of(0x91)));
});
test('decodes packed BCD single values without losing digits', () => {
  assert.equal(decode([0x91,0x20,0x1d,0x41,0x12,0x50,0]),'PRINT 1.25');
  assert.equal(decode([0x91,0x20,0x1d,0x43,0x12,0x34,0x56]),'PRINT 1.23456E+2');
  assert.throws(()=>decode([0x91,0x20,0x1f,0x41,0x12,0x34,0x56,0x78,0,0,0]),/Unsupported double-precision/);
  assert.equal(decode([0x1d,0,0,0,0]),'0');
  assert.equal(decode([0x1d,0xc0,0x12,0,0]),'-1.2E-1');
});
test('rejects unknown, incomplete and unsupported values', () => {
  assert.throws(()=>decode([0xff,0xff]),/Unknown/);
  assert.throws(()=>decode([0x1c,0]),/Truncated/);
  assert.throws(()=>decode([0x1d,0x41,0xfa,0,0]),/Invalid BCD/);
  assert.throws(()=>decode([0x1f,0x41,0]),/Truncated/);
  assert.throws(()=>decode([0x1d,0,0x12,0,0]),/Ambiguous/);
  assert.throws(()=>decode([0x0d,1,128]),/Unresolved/);
});
