import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('AND47 counter transitions match PAL at bit-mask boundaries', () => {
  const lines=['10 ON ERROR GOTO 500'];
  const inputs=[13,14,15,16,45,46,47,48];
  for(let i=0;i<inputs.length;i++) lines.push(`${20+i*10} X=${inputs[i]}:POKE &HC100+${i},(X+1)AND47`);
  lines.push('110 X=14:FOR I=0 TO 5:X=(X+1)AND47:POKE &HC108+I,X:NEXT I');
  lines.push('120 X=46:FOR I=0 TO 5:X=(X+1)AND47:POKE &HC10E+I,X:NEXT I');
  lines.push('130 POKE &HC1F0,1:END');
  lines.push('500 POKE &HC1F1,ERR:POKE &HC1F2,ERL/10:POKE &HC1F0,2:END');
  const machine=createMachine({dialect:'msx'});
  machine.initialize();machine.loadText(lines.join('\n'));machine.run({maxStatements:500});
  const bytes=[...machine.state.MEM.slice(0xc1f0,0xc1f3),...machine.state.MEM.slice(0xc100,0xc114)];
  assert.deepEqual(bytes,[1,0,0,14,15,0,1,46,47,32,33,15,0,1,2,3,4,47,32,33,34,35,36]);
});
