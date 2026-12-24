import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeMsxUnsignedInteger,encodeMsxLineNumber,encodeMsxRadixInteger} from '../../src/experiments/application-basic/tokenized-numeric-write.mjs';
import {decodeMsxTokenizedLine} from '../../src/experiments/application-basic/msx-tokenized-line.mjs';

test('encodes bounded unsigned MSX numeric literals and line references', () => {
  for(const n of [0,1,9,10,255,256,32767])assert.equal(decodeMsxTokenizedLine(encodeMsxUnsignedInteger(n)),String(n));
  assert.deepEqual([...encodeMsxUnsignedInteger(0)],[0x11]);
  assert.deepEqual([...encodeMsxUnsignedInteger(255)],[0x0f,0xff]);
  assert.deepEqual([...encodeMsxUnsignedInteger(256)],[0x1c,0x00,0x01]);
  assert.equal(decodeMsxTokenizedLine(encodeMsxLineNumber(65529)),'65529');
});

test('encodes bounded radix literals and rejects unsupported numeric forms', () => {
  assert.equal(decodeMsxTokenizedLine(encodeMsxRadixInteger(65535,16)),'&HFFFF');
  assert.equal(decodeMsxTokenizedLine(encodeMsxRadixInteger(255,8)),'&O377');
  for(const value of [-1,1.5,32768,NaN])assert.throws(()=>encodeMsxUnsignedInteger(value),RangeError);
  assert.throws(()=>encodeMsxLineNumber(65530),RangeError);
  assert.throws(()=>encodeMsxRadixInteger(2,2),RangeError);
});
