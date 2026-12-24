import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('integer division and MOD write adjacent array elements as in PAL', () => {
  const lines=['10 DIM Q(11)'], inputs=[0,1,15,16,31,255];
  for(let i=0;i<inputs.length;i++) {
    lines.push(`${20+i*10} T=${inputs[i]}:Q(${i*2})=T\\16-1:Q(${i*2+1})=T MOD 16-1`);
  }
  lines.push('90 FOR I=0 TO 11:POKE &HC100+I,Q(I)+1:NEXT I');
  lines.push('100 POKE &HC1F0,1:END');
  const machine=createMachine({dialect:'msx'});
  machine.initialize();machine.loadText(lines.join('\n'));machine.run({maxStatements:500});
  const bytes=[machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc10c)];
  assert.deepEqual(bytes,[1,0,0,0,1,0,15,1,0,1,15,15,15]);
});
