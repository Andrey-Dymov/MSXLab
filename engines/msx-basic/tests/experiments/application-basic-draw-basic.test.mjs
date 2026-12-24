import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('DRAW supports blank moves, colour and directional strokes in SCREEN 2',()=>{
 const source='10 SCREEN 2:DRAW "BM10,10C6R4D4"\n20 PRINT POINT(10,10);POINT(14,10);POINT(14,14):END';
 assert.equal(runApplicationBasic(source),' 6  6  6 \n');
});

test('DRAW N draws without changing the cursor for the following move',()=>{
 const source='10 SCREEN 2:DRAW "BM10,10NR4D3"\n20 PRINT PEEK(&HFCB7);PEEK(&HFCB9):END';
 assert.equal(runApplicationBasic(source),' 10  13 \n');
});

test('unsupported DRAW commands are rejected',()=>{
 assert.throws(()=>runApplicationBasic('10 SCREEN 2:DRAW "R4Q1":END'),/пока не поддерживается/);
});

test('DRAW A rotates directional moves according to the MSX specification diagram',()=>{
 for(const [angle,x,y] of [[0,10,7],[1,7,10],[2,10,13],[3,13,10]]){
  const source=`10 SCREEN 2:DRAW "BM10,10A${angle}U3"\n20 PRINT PEEK(&HFCB7);PEEK(&HFCB9):END`;
  assert.equal(runApplicationBasic(source),` ${x}  ${y} \n`);
 }
});

test('DRAW rotates relative M but keeps absolute M in screen coordinates',()=>{
 const relative='10 SCREEN 2:DRAW "BM10,10A1M+3,+0"\n20 PRINT PEEK(&HFCB7);PEEK(&HFCB9):END';
 const absolute='10 SCREEN 2:DRAW "A1BM20,30"\n20 PRINT PEEK(&HFCB7);PEEK(&HFCB9):END';
 assert.equal(runApplicationBasic(relative),' 10  7 \n');
 assert.equal(runApplicationBasic(absolute),' 20  30 \n');
});

test('DRAW substitutes numeric variables in GML parameters',()=>{
 const source='10 SCREEN 2:X=10:Y=7:Y%=20:DRAW "BM=X;,=Y%;R=X;"\n20 PRINT PEEK(&HFCB7);PEEK(&HFCB9):END';
 assert.equal(runApplicationBasic(source),' 20  20 \n');
});

test('DRAW supports signed variables in relative M coordinates',()=>{
 const source='10 SCREEN 2:X=3:Y=4:DRAW "BM20,20;M+=X;,-=Y;"\n20 PRINT PEEK(&HFCB7);PEEK(&HFCB9):END';
 assert.equal(runApplicationBasic(source),' 23  16 \n');
});

test('DRAW ignores spaces within commands, parameters and expanded strings',()=>{
 const source='10 SCREEN 2:X1=3:Y=4:A$="R 1 0":DRAW "BM 20,20;M + = X 1;,- = Y ;X A $;"\n20 PRINT PEEK(&HFCB7);PEEK(&HFCB9):END';
 assert.equal(runApplicationBasic(source),' 33  16 \n');
});

test('DRAW requires a semicolon after a variable parameter',()=>{
 assert.throws(()=>runApplicationBasic('10 SCREEN 2:X=3:DRAW "R=X":END'),/переменная/);
});

test('DRAW permits semicolons between numeric GML commands',()=>{
 const source='10 SCREEN 2:DRAW "BM10,10;C6;R4;D3"\n20 PRINT PEEK(&HFCB7);PEEK(&HFCB9):END';
 assert.equal(runApplicationBasic(source),' 14  13 \n');
});

test('DRAW X expands nested string variables as GML',()=>{
 const source='10 SCREEN 2:A$="R3XB$;":B$="D2"\n20 DRAW "BM10,10XA$;"\n30 PRINT PEEK(&HFCB7);PEEK(&HFCB9):END';
 assert.equal(runApplicationBasic(source),' 13  12 \n');
});

test('DRAW rejects recursive X expansion without hanging',()=>{
 assert.throws(()=>runApplicationBasic('10 SCREEN 2:A$="XA$;":DRAW "XA$;":END'),/вложенность X/);
});

test('DRAW X accepts a DEFSTR string variable without a dollar suffix',()=>{
 const source='10 DEFSTR A:A="R3":SCREEN 2:DRAW "BM10,10XA;"\n20 PRINT PEEK(&HFCB7);PEEK(&HFCB9):END';
 assert.equal(runApplicationBasic(source),' 13  10 \n');
});

test('DRAW X rejects an unsuffixed numeric variable',()=>{
 const source='10 ON ERROR GOTO 100\n20 A=1:SCREEN 2:DRAW "XA;"\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END';
 assert.equal(runApplicationBasic(source),'ERROR 13  20 \n');
});
