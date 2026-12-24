import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('STR$ followed by RIGHT$(LEN-1) matches PAL for selected values', () => {
  const lines=[], inputs=[0,1,42,100,-1];
  for(let i=0;i<inputs.length;i++) {
    const n=10+i*20;
    lines.push(`${n} T$=STR$(${inputs[i]}):T$=RIGHT$(T$,LEN(T$)-1)`);
    lines.push(`${n+10} POKE &HC100+${i*5},LEN(T$):FOR J=1 TO LEN(T$):POKE &HC100+${i*5}+J,ASC(MID$(T$,J,1)):NEXT J`);
  }
  lines.push('120 POKE &HC1F0,1:END');
  const machine=createMachine({dialect:'msx'});
  machine.initialize();machine.loadText(lines.join('\n'));machine.run({maxStatements:500});
  assert.deepEqual([machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc119)],
    [1,1,48,0,0,0,1,49,0,0,0,2,52,50,0,0,3,49,48,48,0,1,49,0,0,0]);
});
