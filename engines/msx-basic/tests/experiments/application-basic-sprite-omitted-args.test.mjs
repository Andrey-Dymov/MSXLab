import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
test('PUT SPRITE preserves omitted colour and pattern in SCREEN 2 16x16, as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2,2:PUT SPRITE 0,(10,20),6,5\n20 PUT SPRITE 0,,11\n30 FOR I=0 TO 3:POKE &HC100+I,VPEEK(&H1B00+I):NEXT I\n40 PUT SPRITE 0,,,3\n50 FOR I=0 TO 3:POKE &HC104+I,VPEEK(&H1B00+I):NEXT I:END');
 m.run({maxStatements:500});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc108)),[20,10,20,11,20,10,12,11]);
});

test('first PUT SPRITE uses initial attributes in SCREEN 1 and SCREEN 2 8x8, as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 COLOR 15,4,4:SCREEN 1,0:PUT SPRITE 1,(10,20):PUT SPRITE 2,(20,30),6\n20 FOR I=0 TO 7:POKE &HC100+I,VPEEK(&H1B04+I):NEXT I\n30 SCREEN 2,0:PUT SPRITE 1,(10,20):PUT SPRITE 2,(20,30),6\n40 FOR I=0 TO 7:POKE &HC108+I,VPEEK(&H1B04+I):NEXT I:END');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc110)),[20,10,1,15,30,20,2,6,20,10,1,15,30,20,2,6]);
});

test('first omitted sprite color uses current foreground in SCREEN 1 and 2, as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 COLOR 6,4,4:SCREEN 1,0:PUT SPRITE 1,(10,20):PUT SPRITE 2,(20,30),6\n20 FOR I=0 TO 7:POKE &HC100+I,VPEEK(&H1B04+I):NEXT I\n30 SCREEN 2,0:PUT SPRITE 1,(10,20):PUT SPRITE 2,(20,30),6\n40 FOR I=0 TO 7:POKE &HC108+I,VPEEK(&H1B04+I):NEXT I:END');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc110)),[20,10,1,6,30,20,2,6,20,10,1,6,30,20,2,6]);
});

test('changing foreground after SCREEN preserves initial sprite attributes, as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 1,0:COLOR 6,4,4:PUT SPRITE 1,(10,20):PUT SPRITE 2,(20,30),6\n20 FOR I=0 TO 7:POKE &HC100+I,VPEEK(&H1B04+I):NEXT I\n30 COLOR 15,4,4:SCREEN 2,0:COLOR 6,4,4:PUT SPRITE 1,(10,20):PUT SPRITE 2,(20,30),6\n40 FOR I=0 TO 7:POKE &HC108+I,VPEEK(&H1B04+I):NEXT I:END');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc110)),[20,10,1,15,30,20,2,6,20,10,1,15,30,20,2,6]);
});

test('initial 16x16 sprite patterns in SCREEN 1 and 2 use BASIC indices, as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 COLOR 15,4,4:SCREEN 1,2:PUT SPRITE 1,(10,20):PUT SPRITE 2,(20,30),6\n20 FOR I=0 TO 7:POKE &HC100+I,VPEEK(&H1B04+I):NEXT I\n30 SCREEN 2,2:PUT SPRITE 1,(10,20):PUT SPRITE 2,(20,30),6\n40 FOR I=0 TO 7:POKE &HC108+I,VPEEK(&H1B04+I):NEXT I:END');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc110)),[20,10,4,15,30,20,8,6,20,10,4,15,30,20,8,6]);
});

test('SCREEN with only sprite size resets sprite attributes, preserving X and VRAM, as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2,2:VPOKE 0,90:PUT SPRITE 1,(10,20),6,1:SCREEN ,2\n20 FOR I=0 TO 3:POKE &HC100+I,VPEEK(&H1B04+I):NEXT I:POKE &HC10C,VPEEK(0)\n30 SCREEN 1,0:PUT SPRITE 1,(10,20),6,1:SCREEN ,2\n40 FOR I=0 TO 3:POKE &HC104+I,VPEEK(&H1B04+I):NEXT I\n50 SCREEN 2,0:PUT SPRITE 1,(10,20),6,1:SCREEN ,0\n60 FOR I=0 TO 3:POKE &HC108+I,VPEEK(&H1B04+I):NEXT I:END');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc10d)),[209,10,4,15,209,10,4,15,209,10,1,15,90]);
});

test('omitted 16x16 sprite pattern preserves all raw bits written by VPOKE, as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2,2:VPOKE &H1B02,5:VPOKE &H1B06,7\n20 PUT SPRITE 0,,11:PUT SPRITE 1,(10,20),6:END');
 m.run({maxStatements:500});const v=m.state.msxVideo;
 assert.deepEqual(Array.from({length:8},(_,i)=>v.read(0x1b00+i)),[209,0,5,11,20,10,7,6]);
});

test('PUT SPRITE after raw VPOKE attributes matches selected PAL omitted cases',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2,2:VPOKE &H1B03,&H76:VPOKE &H1B07,&HF6\n20 PUT SPRITE 0,(10,20):PUT SPRITE 1,,11:END');
 m.run({maxStatements:500});const v=m.state.msxVideo;
 assert.deepEqual(Array.from({length:8},(_,i)=>v.read(0x1b00+i)),[20,10,0,6,209,0,4,139]);
});
