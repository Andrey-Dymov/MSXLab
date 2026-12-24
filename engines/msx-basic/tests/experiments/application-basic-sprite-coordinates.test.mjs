import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
test('PUT SPRITE stores low coordinate bytes and early-clock flag as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2,0:PUT SPRITE 0,(-33,0),6,1:PUT SPRITE 1,(256,0),6,1\n20 PUT SPRITE 2,(-257,-33),6,1:PUT SPRITE 3,(512,256),6,1\n30 PUT SPRITE 4,(-32,-32),6,1:PUT SPRITE 5,(-1,218),6,1:END');
 m.run({maxStatements:500});const v=m.state.msxVideo;
 assert.deepEqual(Array.from({length:24},(_,i)=>v.read(0x1b00+i)),[0,255,1,134,0,0,1,6,223,31,1,134,0,0,1,6,224,0,1,134,218,31,1,134]);
});

test('PUT SPRITE without coordinates preserves raw X and early-clock flag as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2,0:PUT SPRITE 0,(-33,0),6,1:PUT SPRITE 0,,11\n20 PUT SPRITE 1,(-15,10),6,1:PUT SPRITE 1,,11\n30 PUT SPRITE 2,(256,20),6,1:PUT SPRITE 2,,11:END');
 m.run({maxStatements:500});const v=m.state.msxVideo;
 assert.deepEqual(Array.from({length:12},(_,i)=>v.read(0x1b00+i)),[0,255,1,139,10,17,1,139,20,0,1,11]);
});
