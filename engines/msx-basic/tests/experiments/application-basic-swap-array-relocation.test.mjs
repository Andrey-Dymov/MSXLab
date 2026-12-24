import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('SWAP keeps array targets after creating a later scalar',()=>{
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 DIM A(0),C$(0):A(0)=42:C$(0)="X"\n20 SWAP A(0),B:SWAP C$(0),D$\n30 POKE &HC100,A(0):POKE &HC101,B:POKE &HC102,LEN(C$(0)):POKE &HC103,ASC(D$):END');
  m.run({maxStatements:100});
  assert.deepEqual([...m.state.MEM.slice(0xc100,0xc104)],[0,42,0,88]);
});
