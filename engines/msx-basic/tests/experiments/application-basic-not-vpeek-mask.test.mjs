import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('AND NOT VPEEK masks VRAM bytes like PAL', () => {
  const lines=['10 SCREEN 2'];
  const masks=[0,15,85,255], pixels=[0,15,170,255];
  for(let i=0;i<4;i++) lines.push(`${20+i*10} VPOKE ${i},${masks[i]}:POKE &HC120+${i},256+(NOT VPEEK(${i}))`);
  for(let i=0;i<4;i++) for(let j=0;j<4;j++) {
    const k=i*4+j;
    lines.push(`${60+k*10} VPOKE ${512+k},${pixels[j]} AND NOT VPEEK(${i}):POKE &HC100+${k},VPEEK(${512+k})`);
  }
  lines.push('230 POKE &HC1F0,1:END');
  const machine=createMachine({dialect:'msx'});
  machine.initialize();machine.loadText(lines.join('\n'));machine.run({maxStatements:1000});
  const bytes=[machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc110),...machine.state.MEM.slice(0xc120,0xc124)];
  assert.deepEqual(bytes,[1,0,15,170,255,0,0,160,240,0,10,170,170,0,0,0,0,255,240,170,0]);
});
