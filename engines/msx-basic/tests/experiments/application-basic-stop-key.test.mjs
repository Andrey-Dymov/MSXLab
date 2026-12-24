import test from 'node:test';
import assert from 'node:assert/strict';
import { isStopEventKey } from '../../src/experiments/application-basic/stop-key.mjs';

test('Ctrl+Escape or Ctrl+Pause signals STOP; ordinary keys are unchanged', () => {
  assert.equal(isStopEventKey({key:'Escape',ctrlKey:true}), true);
  assert.equal(isStopEventKey({key:'Pause',ctrlKey:true}), true);
  for (const event of [
    {key:'Escape'}, {key:'a',ctrlKey:true}, {key:'Escape',ctrlKey:true,repeat:true},
    {key:'Escape',ctrlKey:true,metaKey:true}, {key:'Escape',ctrlKey:true,altKey:true},
  ]) assert.equal(isStopEventKey(event), false);
});
