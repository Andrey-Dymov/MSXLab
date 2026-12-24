import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('INSTR supports both MSX forms, offsets and empty strings', () => {
  const source='10 PRINT INSTR("BANANA","AN");INSTR(1,"BANANA","AN");INSTR(3,"BANANA","AN")\n20 PRINT INSTR("","");INSTR("ABC","");INSTR(4,"ABC","")\n30 END';
  assert.equal(runApplicationBasic(source),' 2  2  4 \n 0  1  0 \n');
});

test('INSTR searches zero and 255 bytes without truncating binary strings', () => {
  const source='10 A$=CHR$(65)+CHR$(0)+CHR$(255)+CHR$(0)\n20 PRINT INSTR(A$,CHR$(0));INSTR(3,A$,CHR$(0));INSTR(A$,CHR$(255));INSTR(4,A$,CHR$(255)):END';
  assert.equal(runApplicationBasic(source),' 2  4  3  0 \n');
});

test('INSTR starting position uses the MSX byte range', () => {
  for(const [start,expected] of [[0,'ERROR 5  20 \n'],[1,' 2 \n'],[255,' 0 \n'],[256,'ERROR 5  20 \n']]){
    const source=`10 ON ERROR GOTO 100\n20 PRINT INSTR(${start},"BANANA","AN"):END\n100 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),expected);
  }
});

test('INSTR truncates checked fractional starting positions before range validation', () => {
  for(const [start,expected] of [[-0.1,'ERROR 5  20 \n'],[0.9,'ERROR 5  20 \n'],[255.9,' 0 \n'],[256.1,'ERROR 5  20 \n']]){
    const source=`10 ON ERROR GOTO 100\n20 PRINT INSTR(${start},"BANANA","AN"):END\n100 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),expected);
  }
});

test('STRING$ repeats numeric codes and first character of strings', () => {
  const source='10 PRINT STRING$(4,65);"/";STRING$(4,"A");"/";STRING$(4,"ABC")\n20 A$="Z":PRINT STRING$(3,A$)\n30 END';
  assert.equal(runApplicationBasic(source),'AAAA/AAAA/AAAA\nZZZ\n');
});

test('STRING$ rejects an empty character string even for zero length', () => {
  for(const count of [4,0]){
    const source=`10 ON ERROR GOTO 100\n20 PRINT LEN(STRING$(${count},"")):END\n100 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),'ERROR 5  20 \n');
  }
});

test('STRING$ numeric character code uses the MSX byte range', () => {
  for(const [code,expected] of [[-1,'ERROR 5  20 \n'],[0,' 0 \n'],[255,' 255 \n'],[256,'ERROR 5  20 \n']]){
    const source=`10 ON ERROR GOTO 100\n20 PRINT ASC(STRING$(1,${code})):END\n100 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),expected);
  }
});

test('STRING$ truncates checked fractional numeric character codes', () => {
  for(const [code,expected] of [[-0.1,' 0 \n'],[0.9,' 0 \n'],[255.9,' 255 \n'],[256.1,'ERROR 5  20 \n']]){
    const source=`10 ON ERROR GOTO 100\n20 PRINT ASC(STRING$(1,${code})):END\n100 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),expected);
  }
});

test('STRING$ truncates checked fractional lengths before range validation', () => {
  for(const [count,expected] of [[-0.1,' 0 \n'],[0.9,' 0 \n'],[255.9,' 255 \n'],[256.1,'ERROR 5  20 \n']]){
    const source=`10 ON ERROR GOTO 100\n20 PRINT LEN(STRING$(${count},65)):END\n100 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),expected);
  }
});

test('STRING$ retains zero and 255 byte patterns during concatenation', () => {
  const source='10 A$=STRING$(3,CHR$(0))+"X":B$=STRING$(2,CHR$(255))\n20 PRINT LEN(A$);ASC(A$);ASC(RIGHT$(A$,1));ASC(B$):END';
  assert.equal(runApplicationBasic(source),' 4  0  88  255 \n');
});
