import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tapeSpeedProfileAddress } from '../../src/rom/basic-tape-speed.mjs';
test('cassette speed selects the matching timing profile',()=>{
  assert.equal(tapeSpeedProfileAddress(1),0xf3fc);
  assert.equal(tapeSpeedProfileAddress(2),0xf401);
  assert.throws(()=>tapeSpeedProfileAddress(0),RangeError);
  assert.throws(()=>tapeSpeedProfileAddress(3),RangeError);
});
