import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('KEY assigns a function-key macro and informs the host',()=>{
  const updates=[];
  const m=createMachine({dialect:'msx',setFunctionKey:(index,value)=>updates.push([index,[...value]])});
  m.initialize();m.loadText('10 KEY 1,"ABC":KEY 10,"Z"+CHR$(13):END');m.run({maxStatements:100});
  assert.deepEqual(updates,[[0,[65,66,67]],[9,[90,13]]]);
  assert.deepEqual([...m.state.msxFunctionKeys[0]],[65,66,67]);
});
