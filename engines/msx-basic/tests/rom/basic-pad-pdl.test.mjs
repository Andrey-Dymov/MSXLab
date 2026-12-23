import { test } from 'node:test';
import assert from 'node:assert/strict';
import { padResultMode } from '../../src/rom/basic-pad-pdl.mjs';
test('PAD selector mode is determined by the low two bits',()=>{
  for(let value=0;value<256;value++)assert.equal(padResultMode(value),[1,2].includes(value&3)?'number':'boolean');
  assert.throws(()=>padResultMode(256),RangeError);
});
