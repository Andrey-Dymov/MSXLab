import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('map indices convert to adjacent coordinate arrays like PAL', () => {
  const lines=['10 DIM X(6),Y(6)'], inputs=[0,1,31,32,33,671,672];
  for(let i=0;i<inputs.length;i++) lines.push(`${20+i*10} T=${inputs[i]}:X(${i})=(T MOD 32)*8:Y(${i})=(T\\32)*8-1`);
  lines.push('100 FOR I=0 TO 6:POKE &HC100+I,X(I):POKE &HC110+I,Y(I)+1:NEXT I');
  lines.push('110 POKE &HC1F0,1:END');
  const machine=createMachine({dialect:'msx'});
  machine.initialize();machine.loadText(lines.join('\n'));machine.run({maxStatements:500});
  assert.deepEqual([machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc107),...machine.state.MEM.slice(0xc110,0xc117)],
    [1,0,8,248,0,8,248,0,0,0,0,8,8,160,168]);
});
