import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('CIRCLE draws cardinal points in SCREEN 2',()=>{
 const source='10 SCREEN 2:CIRCLE (32,32),8,15\n20 PRINT POINT(40,32);POINT(24,32);POINT(32,40);POINT(32,24):END';
 assert.equal(runApplicationBasic(source),' 15  15  15  15 \n');
});

test('CIRCLE STEP uses the current graphics position',()=>{
 const source='10 SCREEN 2:PSET (20,20),15:CIRCLE STEP(2,3),0,15\n20 PRINT POINT(22,23):END';
 assert.equal(runApplicationBasic(source),' 15 \n');
});

test('CIRCLE draws an arc from the right toward the top',()=>{
 const source='10 SCREEN 2:CIRCLE (32,32),8,15,0,1.57\n20 PRINT POINT(40,32)=15;POINT(32,24)=15;POINT(24,32)=15:END';
 assert.equal(runApplicationBasic(source),'-1 -1  0 \n');
});

test('negative CIRCLE start adds a line to the center',()=>{
 const source='10 SCREEN 2:CIRCLE (32,32),8,15,-.1,1.57\n20 PRINT POINT(32,32)=15:END';
 assert.equal(runApplicationBasic(source),'-1 \n');
});


test('CIRCLE draws ellipses with an explicit aspect ratio',()=>{
 const source='10 SCREEN 2:CIRCLE (32,32),8,15,,,0.5\n20 PRINT POINT(40,32);POINT(24,32);POINT(32,36);POINT(32,28):END';
 assert.equal(runApplicationBasic(source),' 15  15  15  15 \n');
});

test('CIRCLE with aspect zero draws a horizontal line',()=>{
 const source='10 SCREEN 2:CIRCLE (32,32),8,15,,,0\n20 PRINT POINT(24,32)=15;POINT(32,32)=15;POINT(40,32)=15;POINT(32,31)=15:END';
 assert.equal(runApplicationBasic(source),'-1 -1 -1  0 \n');
});

test('CIRCLE reports overflow for coordinates and radius outside integer range',()=>{
 for(const circle of ['CIRCLE (32768,10),1','CIRCLE (10,-32769),1','CIRCLE (10,10),32768']){
  const source=`10 ON ERROR GOTO 100\n20 SCREEN 2:${circle}\n30 END\n100 PRINT ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),' 6  20 \n');
 }
});

test('CIRCLE accepts a tall aspect while keeping the largest radius',()=>{
 const source='10 SCREEN 2:CIRCLE (32,32),8,15,,,2\n20 PRINT POINT(36,32);POINT(28,32);POINT(32,40);POINT(32,24):END';
 assert.equal(runApplicationBasic(source),' 15  15  15  15 \n');
});
