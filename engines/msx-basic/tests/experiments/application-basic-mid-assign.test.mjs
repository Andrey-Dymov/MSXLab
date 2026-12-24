import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('MID$ starting position uses the MSX byte range', () => {
  for(const [start,expected] of [[0,'ERROR 5  20 \n'],[1,' 1 \n'],[255,' 0 \n'],[256,'ERROR 5  20 \n']]){
    const source=`10 ON ERROR GOTO 100\n20 PRINT LEN(MID$("ABCDE",${start},1)):END\n100 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),expected);
  }
});

test('MID$ function truncates checked fractional position and length', () => {
  for(const [kind,n,expected] of [['START',-0.1,'ERROR 5  20 \n'],['START',0.9,'ERROR 5  20 \n'],['START',255.9,' 0 \n'],['START',256.1,'ERROR 5  20 \n'],['LENGTH',-0.1,' 0 \n'],['LENGTH',0.9,' 0 \n'],['LENGTH',255.9,' 3 \n'],['LENGTH',256.1,'ERROR 5  20 \n']]){
    const expr=kind==='START'?`MID$("ABC",${n},1)`:`MID$("ABC",1,${n})`;
    const source=`10 ON ERROR GOTO 100\n20 PRINT LEN(${expr}):END\n100 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),expected);
  }
});

test('MID$ replaces part of an existing string without changing its length', () => {
  assert.equal(runApplicationBasic('10 A$="ABCD":MID$(A$,2,1)="X":PRINT A$'), 'AXCD\n');
  assert.equal(runApplicationBasic('10 A$="ABCDEFG":MID$(A$,4)="XYZ":PRINT A$'), 'ABCXYZG\n');
  assert.equal(runApplicationBasic('10 A$="ABCDE":MID$(A$,2,3)="Z":PRINT A$'), 'AZCDE\n');
  assert.equal(runApplicationBasic('10 A$="ABCDE":MID$(A$,2,0)="XY":PRINT A$'), 'ABCDE\n');
  assert.match(runApplicationBasic('10 A$="ABCDE":MID$(A$,9)="Z":PRINT A$'), /FC ERROR|Illegal function call/i);
});

test('MID$ assignment checks the end of the destination string', () => {
  assert.match(runApplicationBasic('10 A$="ABCDE":MID$(A$,6)="Z"'), /FC ERROR|Illegal function call/i);
  assert.match(runApplicationBasic('10 A$="":MID$(A$,1)="Z"'), /FC ERROR|Illegal function call/i);
  assert.match(runApplicationBasic('10 A$="ABCDE":MID$(A$,6)=""'), /FC ERROR|Illegal function call/i);
  assert.match(runApplicationBasic('10 A$="ABCDE":MID$(A$,6,1)=""'), /FC ERROR|Illegal function call/i);
  assert.equal(runApplicationBasic('10 A$="ABCDE":MID$(A$,6,0)="Z":PRINT A$'), 'ABCDE\n');
  assert.equal(runApplicationBasic('10 A$="ABCDE":MID$(A$,5)="Z":PRINT A$'), 'ABCDZ\n');
});

test('MID$ assignment truncates checked fractional position and length', () => {
  const cases=[['MID$(A$,-0.1,0)="X"',null],['MID$(A$,0.9,0)="X"',null],['MID$(A$,255.9,0)="X"','ABCDE'],['MID$(A$,256.1,0)="X"',null],['MID$(A$,2,-0.1)="X"','ABCDE'],['MID$(A$,2,0.9)="X"','ABCDE'],['MID$(A$,2,255.9)="X"','AXCDE'],['MID$(A$,2,256.1)="X"',null]];
  for(const [command,expected] of cases){
    const source=`10 ON ERROR GOTO 100:A$="ABCDE"\n20 ${command}\n30 PRINT A$:END\n100 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),expected===null?'ERROR 5  20 \n':`${expected}\n`);
  }
});

test('MID$ works with arrays and keeps independently assigned strings intact', () => {
  assert.equal(runApplicationBasic('10 A$(1)="ABC":MID$(A$(1),2)="XYZ":PRINT A$(1)'), 'AXY\n');
  assert.equal(runApplicationBasic('10 A$="ABCDE":B$=A$:MID$(A$,2,2)="XY":PRINT A$;"/";B$'), 'AXYDE/ABCDE\n');
});

test('MID$ checks the target type and start position', () => {
  assert.match(runApplicationBasic('10 A$="A":MID$(A$,0)="X"'), /FC ERROR|Illegal function call/i);
  assert.match(runApplicationBasic('10 A=1:MID$(A,1)="X"'), /TM ERROR|Type mismatch/i);
});
