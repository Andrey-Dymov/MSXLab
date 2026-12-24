import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
test('SCREEN 1 16x16 sprite attributes and pattern match MSX1 PAL VRAM',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 1,2:SPRITE$(1)="ABCD":PUT SPRITE 0,(10,20),6,1\n20 PUT SPRITE 1,(30,40),9,1:END');
 m.run({maxStatements:500});const v=m.state.msxVideo;
 assert.deepEqual(Array.from({length:8},(_,i)=>v.read(0x1b00+i)),[20,10,4,6,40,30,4,9]);
 assert.deepEqual(Array.from({length:32},(_,i)=>v.read(0x3820+i)),[65,66,67,68,...Array(28).fill(0)]);
});

test('SCREEN 1 16x16 sprite layer contains pixels and leaves background transparent',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 1,2:SPRITE$(0)=STRING$(32,255):PUT SPRITE 0,(10,20),6,0:END');
 m.run({maxStatements:500});const layer=m.state.msxVideo.spritePixels();
 assert.equal(layer[21*256+10],6);
 assert.equal(layer[36*256+25],6);
 assert.equal(layer[20*256+10],255);
 assert.equal(layer[21*256+26],255);
});

test('SCREEN 1 initialises VDP background register with the current border',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 1,3,0:POKE &HC100,VDP(7)\n20 COLOR 15,1,1:SCREEN 1,2,0:POKE &HC101,VDP(7):END');
 m.run({maxStatements:500});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc102)),[4,1]);
});

test('SCREEN 1 COLOR updates the border register, as observed in MSX1 PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 1:COLOR 15,1,1:POKE &HC100,VDP(7)\n20 COLOR 2,3,7:POKE &HC101,VDP(7)\n30 COLOR ,,4:POKE &HC102,VDP(7):END');
 m.run({maxStatements:500});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc103)),[1,7,4]);
});

test('SCREEN 1 16x16 magnified sets VDP register 1 to 0xe3 as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 1,3:POKE &HC100,VDP(1):SCREEN 2,2:POKE &HC101,VDP(1):END');
 m.run({maxStatements:500});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc102)),[0xe3,0xe2]);
});

test('SPRITE$ with NUL and high bytes matches selected PAL 8x8 and 16x16 patterns',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 1,0:I=1:S$=CHR$(0)+CHR$(255)+CHR$(128):SPRITE$(I)=S$\n20 POKE &HC120,LEN(SPRITE$(I)):FOR J=0 TO 7:POKE &HC100+J,VPEEK(&H3808+J):NEXT J\n30 SCREEN 2,2:I=1:SPRITE$(I)=S$\n40 POKE &HC121,LEN(SPRITE$(I)):FOR J=0 TO 7:POKE &HC108+J,VPEEK(&H3820+J):NEXT J:END');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc110)),[0,255,128,0,0,0,0,0,0,255,128,0,0,0,0,0]);
 assert.deepEqual(Array.from(m.state.MEM.slice(0xc120,0xc122)),[8,32]);
});
