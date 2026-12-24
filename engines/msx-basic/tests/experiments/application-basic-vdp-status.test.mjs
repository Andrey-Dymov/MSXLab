import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic,runApplicationBasicAsync} from '../../src/experiments/application-basic/runtime.mjs';

test('VDP(8) reads the BIOS STATFL byte without clearing it', () => {
  for(const value of [0,32,37,255]) {
    const source=`10 POKE &HF3E7,${value}:PRINT VDP(8);VDP(8):END`;
    assert.equal(runApplicationBasic(source),` ${value}  ${value} \n`,source);
  }
});

test('VDP(8) exposes the collision bit stored in STATFL', () => {
  assert.equal(runApplicationBasic('10 POKE &HF3E7,32:PRINT VDP(8) AND 32:END'),' 32 \n');
});

test('virtual frames update and clear the full observed status byte', async () => {
  let time=0;
  const source='10 POKE &HF3E7,129:SCREEN 2:VPOKE &H3800,255\n'+
    '20 PUT SPRITE 0,(10,10),3,0:PUT SPRITE 1,(10,10),3,0\n'+
    '30 FOR I=1 TO 10:NEXT I\n40 PRINT VDP(8);VDP(8)\n'+
    '50 PUT SPRITE 1,(30,10),3,0:FOR I=1 TO 10:NEXT I\n60 PRINT VDP(8);VDP(8):END';
  const result=await runApplicationBasicAsync(source,{}, {now:()=>time,sliceSize:4,yieldControl:async()=>{time+=20;}});
  assert.equal(result,' 191  191 \n 159  159 \n');
});

test('frame status reports fifth sprite and clears it on a later frame', async () => {
  let time=0;
  const source='10 SCREEN 2:VPOKE &H3800,255\n'+
    '20 FOR I=0 TO 4:PUT SPRITE I,(10+I*10,10),3,0:NEXT I\n'+
    '30 FOR I=1 TO 10:NEXT I\n40 PRINT VDP(8);VDP(8)\n'+
    '50 PUT SPRITE 4,(50,40),3,0:FOR I=1 TO 10:NEXT I\n60 PRINT VDP(8);VDP(8):END';
  const result=await runApplicationBasicAsync(source,{}, {now:()=>time,sliceSize:4,yieldControl:async()=>{time+=20;}});
  assert.equal(result,' 196  196 \n 159  159 \n');
});

test('STATFL is not overwritten by frames while VDP interrupts are disabled', async () => {
  let time=0;
  const source='10 SCREEN 2:VDP(1)=VDP(1) AND 223:POKE &HF3E7,37\n'+
    '20 FOR I=1 TO 10:NEXT I\n30 PRINT VDP(8);VDP(8):END';
  const result=await runApplicationBasicAsync(source,{}, {now:()=>time,sliceSize:4,yieldControl:async()=>{time+=20;}});
  assert.equal(result,' 37  37 \n');
});
