import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
test('SCREEN 1 exposes the active width in LINL32 and LINLEN',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 1:POKE &HC100,PEEK(&HF3AF):POKE &HC101,PEEK(&HF3B0)\n20 WIDTH 20:POKE &HC102,PEEK(&HF3AF):POKE &HC103,PEEK(&HF3B0)\n30 WIDTH 32:POKE &HC104,PEEK(&HF3AF):POKE &HC105,PEEK(&HF3B0):END');
 m.run({maxStatements:500});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc106)),[32,32,20,20,32,32]);
});
