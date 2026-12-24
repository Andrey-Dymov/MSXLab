import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('three integer array comparisons joined by AND match PAL', () => {
  const lines=['5 DIM A%(2)'];
  for(let i=0;i<8;i++) {
    const line=10+i*40, values=[0,1,2].map(bit=>(i&(1<<bit))?14:15);
    lines.push(`${line} A%(0)=${values[0]}:A%(1)=${values[1]}:A%(2)=${values[2]}`);
    lines.push(`${line+10} POKE &HC100+${i},1+(A%(0)<>15):POKE &HC108+${i},1+(A%(1)<>15):POKE &HC110+${i},1+(A%(2)<>15)`);
    lines.push(`${line+20} POKE &HC118+${i},1+((A%(0)<>15) AND (A%(1)<>15) AND (A%(2)<>15))`);
    lines.push(`${line+30} IF A%(0)<>15 AND A%(1)<>15 AND A%(2)<>15 THEN POKE &HC120+${i},1 ELSE POKE &HC120+${i},2`);
  }
  lines.push('400 POKE &HC1F0,1:END');
  const machine=createMachine({dialect:'msx'});
  machine.initialize();machine.loadText(lines.join('\n'));machine.run({maxStatements:1000});
  const bytes=[machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc128)];
  assert.deepEqual(bytes,[1,
    1,0,1,0,1,0,1,0, 1,1,0,0,1,1,0,0, 1,1,1,1,0,0,0,0,
    1,1,1,1,1,1,1,0, 2,2,2,2,2,2,2,1]);
});
