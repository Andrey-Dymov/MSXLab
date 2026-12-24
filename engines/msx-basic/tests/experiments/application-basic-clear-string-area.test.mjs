import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('CLEAR reserves an explicit string area reported by FRE',()=>{
 const source='10 CLEAR 300\n20 A$=STRING$(250,65):PRINT FRE(""):END';
 assert.equal(runApplicationBasic(source),' 50 \n');
});

test('CLEAR releases variables and replaces the explicit string capacity',()=>{
 const source='10 CLEAR 10:A$="ABC"\n20 CLEAR 20:PRINT LEN(A$);FRE(""):END';
 assert.equal(runApplicationBasic(source),' 0  20 \n');
});

test('string allocation beyond an explicitly reserved area raises error 14',()=>{
 const source='10 CLEAR 3:ON ERROR GOTO 100\n20 A$="ABCD"\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END';
 assert.equal(runApplicationBasic(source),'ERROR 14  20 \n');
});

test('CLEAR can set a supported high memory address and explicit string area',()=>{
 const source='10 CLEAR 20,&H9000\n20 PRINT PEEK(&HFC4A);PEEK(&HFC4B);FRE(""):END';
 assert.equal(runApplicationBasic(source),' 0  144  20 \n');
});

test('CLEAR can change the high memory address within the host range',()=>{
 const source='10 CLEAR ,&H9000:CLEAR ,&HA000\n20 PRINT PEEK(&HFC4A);PEEK(&HFC4B):END';
 assert.equal(runApplicationBasic(source),' 0  160 \n');
});

test('CLEAR explicitly rejects a high address outside host memory',()=>{
 assert.throws(()=>runApplicationBasic('10 CLEAR ,&HC000:END'),/вне доступной памяти/);
});

test('initial string area defaults to 200 bytes',()=>{
 assert.equal(runApplicationBasic('10 PRINT FRE(""):END'),' 200 \n');
});

test('default string area can be increased with CLEAR',()=>{
 const source='10 CLEAR 300\n20 A$=STRING$(250,65):PRINT LEN(A$);FRE(""):END';
 assert.equal(runApplicationBasic(source),' 250  50 \n');
});
