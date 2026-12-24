import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('POINT/STEP and out-of-screen return match observed PAL SCREEN 2',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(`10 SCREEN 2:COLOR 15,4,4:PSET (8,8),12
20 POKE &HC100,POINT(8,8)+1
30 POKE &HC101,POINT(9,8)+1
40 POKE &HC102,POINT STEP(-1,0)+1
50 POKE &HC103,POINT(-1,0)+1
60 POKE &HC104,POINT(256,0)+1
70 POKE &HC105,POINT(8,192)+1:END`);m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc106)),[13,5,5,0,0,0]);assert.deepEqual(m.state.graphicsCursor,{x:8,y:8});
});
test('POINT STEP works as a PSET colour expression',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(`10 SCREEN 2:COLOR 15,4,4:PSET (10,10),12
20 PSET (20,20),POINT STEP(0,0):END`);m.run({maxStatements:1000});assert.equal(m.state.msxVideo.pixels()[20*256+20],12);assert.doesNotMatch(m.getOutput(),/ERROR/);
});
