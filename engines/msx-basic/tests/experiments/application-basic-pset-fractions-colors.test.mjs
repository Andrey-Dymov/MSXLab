import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
test('PSET/PRESET fractional coordinates and color limits match selected PAL cases',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2:ON ERROR GOTO 200\n20 N=0:PSET (10.9,20.9),6.9:POKE &HC100,POINT(10,20)\n30 N=1:PSET (-.9,-.9),7:POKE &HC101,POINT(0,0)\n40 N=2:PSET (12,20),15.9:POKE &HC102,POINT(12,20)\n50 N=3:PSET (13,20),16:POKE &HC103,POINT(13,20)\n60 N=4:PRESET (14,20),-1:POKE &HC104,POINT(14,20)\n70 END\n200 POKE &HC110+N,ERR:RESUME NEXT');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc105)),[6,7,15,4,4]);
 assert.deepEqual(Array.from(m.state.MEM.slice(0xc110,0xc115)),[0,0,0,5,5]);
});

test('PSET after captaink VDP register setup matches selected PAL addresses',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2:COLOR 15,4,4:VDP(4)=0:VDP(3)=159\n20 PSET (8,72),6\n30 POKE &HC100,VPEEK(&H0108):POKE &HC101,VPEEK(&H0908)\n40 POKE &HC102,VPEEK(&H2108):POKE &HC103,VPEEK(&H2908)\n50 POKE &HC104,VDP(4):POKE &HC105,VDP(3):END');
 m.run({maxStatements:500});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc106)),[0,128,4,100,0,159]);
});

test('islwar VDP border mask and PSET match selected PAL values',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 COLOR 15,1,1:SCREEN 2,2\n20 VDP(7)=(VDP(7) AND &HFC) OR 4:POKE &HF3EB,4\n30 PSET (8,8),2\n40 POKE &HC100,VDP(7):POKE &HC101,PEEK(&HF3EB)\n50 POKE &HC102,VPEEK(&H108):POKE &HC103,VPEEK(&H2108):POKE &HC104,POINT(8,8):END');
 m.run({maxStatements:500});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc105)),[4,4,128,33,2]);
});

test('PSET and PRESET match selected PAL points and VRAM at four screen corners',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2:COLOR 15,4,4:PSET (255,191),6:PSET (0,191),7\n20 PSET (255,0),9:PSET (0,0),6:PRESET (0,0)\n30 POKE &HC100,POINT(255,191):POKE &HC101,POINT(0,191)\n40 POKE &HC102,POINT(255,0):POKE &HC103,POINT(0,0)\n50 POKE &HC104,VPEEK(&H17FF):POKE &HC105,VPEEK(&H37FF)\n60 POKE &HC106,VPEEK(&H1707):POKE &HC107,VPEEK(&H3707)\n70 POKE &HC108,VPEEK(&HF8):POKE &HC109,VPEEK(&H20F8):END');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc10a)),[6,7,9,4,1,100,128,116,1,148]);
});
