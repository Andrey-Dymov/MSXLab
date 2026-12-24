import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('LSET and RSET preserve string length and pad the correct side',()=>{
 const source='10 A$="12345":LSET A$="XY":PRINT "<";A$;">"\n20 A$="12345":RSET A$="XY":PRINT "<";A$;">":END';
 assert.equal(runApplicationBasic(source),'<XY   >\n<   XY>\n');
});

test('LSET and RSET truncate longer values to destination length',()=>{
 const source='10 A$="123":LSET A$="ABCDE":PRINT A$\n20 A$="123":RSET A$="ABCDE":PRINT A$:END';
 assert.equal(runApplicationBasic(source),'ABC\nABC\n');
});

test('LSET rejects a numeric destination',()=>{
 const source='10 ON ERROR GOTO 100\n20 LSET A=1\n30 END\n100 PRINT "ERROR";ERR;ERL:END';
 assert.equal(runApplicationBasic(source),'ERROR 13  20 \n');
});
