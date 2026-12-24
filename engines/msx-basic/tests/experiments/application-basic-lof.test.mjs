import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';

test('LOF returns the input file size before and after reading, and ERR59 after close',()=>{
 const files=createBrowserFiles();files.importFile('T.DAT',Uint8Array.of(65,26,66));
 const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1:PRINT LOF(1)\n30 A$=INPUT$(1,#1):PRINT LOF(1):CLOSE #1\n40 PRINT LOF(1):END\n100 PRINT "ERROR";ERR;ERL:END';
 assert.equal(runApplicationBasic(source,files),' 3 \n 3 \nERROR 59  40 \n');
});

test('LOF literal, REM and longer identifiers are not parsed as the function',()=>{
 const source='10 PRINT "LOF(1)":REM LOF(1)\n20 LOFX=7:PRINT LOFX:END';
 assert.equal(runApplicationBasic(source),'LOF(1)\n 7 \n');
});

test('LOF fails explicitly when the host cannot supply a size',()=>{
 const host={openChannel(){return {read(){return -1;},close(){}};}};
 assert.throws(()=>runApplicationBasic('10 OPEN "T.DAT" FOR INPUT AS #1:PRINT LOF(1):END',host),/LOF:.*не поддерживается/);
});

test('LOF accepts spacing and truncates checked fractional channel values',()=>{
 for(const [expr,expected] of [['LOF (1)',' 6 \n'],['LOF(1.9)',' 6 \n'],['LOF(0)','ERROR 59  30 \n'],['LOF(-0.1)','ERROR 59  30 \n'],['LOF(0.9)','ERROR 59  30 \n']]){
  const files=createBrowserFiles();files.writeFile('T.DAT','\r\nLAST');
  const source=`10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 PRINT ${expr}:END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source,files),expected);
 }
});

test('LOF reports the size at open for OUTPUT and APPEND after writes',()=>{
 for(const [mode,expected] of [['OUTPUT',' 0  0 \nERROR 59  50 \n'],['APPEND',' 3  3 \nERROR 59  50 \n']]){
  const files=createBrowserFiles();files.writeFile('T.DAT','ABC');
  const source=`10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR ${mode} AS #1\n30 A=LOF(1):PRINT #1,"XY";:B=LOF(1):CLOSE #1\n40 PRINT A;B\n50 C=LOF(1):END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source,files),expected);
  assert.equal(files.readFile('T.DAT'),mode==='OUTPUT'?'XY':'ABCXY');
 }
});

test('LOF returns checked full sizes above the signed 16-bit range',()=>{
 for(const size of [32767,32768,65535,65536,65537,131072]){
  const files=createBrowserFiles();files.writeFile('T.DAT','A'.repeat(size));
  const source=`10 OPEN "T.DAT" FOR INPUT AS #1\n20 PRINT -(LOF(1)=${size}):END`;
  assert.equal(runApplicationBasic(source,files),' 1 \n');
 }
});

test('LOF rejects sizes outside the safe JavaScript integer range',()=>{
 const host={openChannel(){return {size(){return Number.MAX_SAFE_INTEGER+1;},read(){return -1;},close(){}};}};
 assert.throws(()=>runApplicationBasic('10 OPEN "T.DAT" FOR INPUT AS #1:PRINT LOF(1):END',host),/LOF:.*не поддерживается/);
});
