import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
test('SCREEN 2 CLS clears patterns and colors but preserves names, as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2:COLOR 15,6,6:VPOKE 0,255:VPOKE &H2000,145\n20 VPOKE &H1800,7:VPOKE &H1801,99:VPOKE &H1AFF,8:CLS:END');
 m.run({maxStatements:500});const v=m.state.msxVideo;
 assert.deepEqual([0,1,0x17ff,0x1800,0x1801,0x18ff,0x1900,0x1aff,0x2000,0x2001,0x37ff].map(i=>v.read(i)),[0,0,0,7,99,255,0,8,6,6,6]);
});

test('SCREEN 2 CLS preserves the graphics cursor for subsequent PSET STEP, as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2:PSET (15,20),6:CLS\n20 POKE &HC100,PEEK(&HFCB7):POKE &HC101,PEEK(&HFCB9)\n30 PSET STEP(1,1),6\n40 POKE &HC102,PEEK(&HFCB7):POKE &HC103,PEEK(&HFCB9)\n50 POKE &HC104,POINT(1,1):POKE &HC105,POINT(16,21):END');
 m.run({maxStatements:500});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc106)),[15,20,16,21,4,6]);
});

test('SCREEN 2 CLS preserves sprite attributes, pattern and VDP mode, as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2,2:SPRITE$(1)="ABCD":PUT SPRITE 0,(10,20),6,1\n20 CLS:FOR I=0 TO 3:POKE &HC100+I,VPEEK(&H1B00+I):NEXT I\n30 FOR I=0 TO 3:POKE &HC104+I,VPEEK(&H3820+I):NEXT I\n40 POKE &HC108,VDP(1):END');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc109)),[20,10,4,6,65,66,67,68,226]);
});

test('SCREEN 2 CLS with selected captaink VDP setup matches PAL VRAM',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2:COLOR 15,6,6:VDP(4)=0:VDP(3)=159:VPOKE 0,255:VPOKE &H2000,145\n20 VPOKE &H1800,7:VPOKE &H1801,99:VPOKE &H1AFF,8:CLS:END');
 m.run({maxStatements:500});const v=m.state.msxVideo;
 assert.deepEqual([0,1,0x17ff,0x1800,0x1801,0x18ff,0x1900,0x1aff,0x2000,0x2001,0x37ff].map(i=>v.read(i)),[0,0,0,7,99,255,0,8,6,6,6]);
});
