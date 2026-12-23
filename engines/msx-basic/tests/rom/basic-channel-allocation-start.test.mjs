import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileTableAddress } from '../../src/rom/basic-channel-allocation-start.mjs';
test('file table reserves a 267-byte block for each channel including channel zero',()=>{
  assert.equal(fileTableAddress(0xf380,0),0xf275);
  assert.equal(fileTableAddress(0xf380,1),0xf16a);
  assert.equal(fileTableAddress(0,0),0xfef5);
  assert.throws(()=>fileTableAddress(0,16),RangeError);
});
