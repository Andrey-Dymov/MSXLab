import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
test('COLOR foreground alone preserves background and border in SCREEN 1 and 2 as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 1:COLOR 2,1,7:COLOR 15\n20 POKE &HC100,PEEK(&HF3E9):POKE &HC101,PEEK(&HF3EA):POKE &HC102,PEEK(&HF3EB):POKE &HC103,VDP(7)\n30 SCREEN 2:COLOR 3,4,6:COLOR 15\n40 POKE &HC104,PEEK(&HF3E9):POKE &HC105,PEEK(&HF3EA):POKE &HC106,PEEK(&HF3EB):POKE &HC107,VDP(7):END');
 m.run({maxStatements:500});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc108)),[15,1,7,7,15,4,6,6]);
});

test('COLOR leaves prior colors intact when a later argument is invalid, as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2:ON ERROR GOTO 200:COLOR 3,4,6\n20 N=0:COLOR 2,16,5\n30 POKE &HC100,PEEK(&HF3E9):POKE &HC101,PEEK(&HF3EA):POKE &HC102,PEEK(&HF3EB):POKE &HC103,VDP(7)\n40 N=1:COLOR 10,1,16\n50 POKE &HC104,PEEK(&HF3E9):POKE &HC105,PEEK(&HF3EA):POKE &HC106,PEEK(&HF3EB):POKE &HC107,VDP(7)\n60 END\n200 POKE &HC110+N,ERR:RESUME NEXT');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc108)),[3,4,6,6,3,4,6,6]);
 assert.deepEqual(Array.from(m.state.MEM.slice(0xc110,0xc112)),[5,5]);
});
