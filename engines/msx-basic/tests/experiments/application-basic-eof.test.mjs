import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';

test('EOF peeks without consuming the next character and reports the end', () => {
  const files=createBrowserFiles(); files.writeFile('TEST.TXT','HELLO\r\n');
  const source='10 OPEN "TEST.TXT" FOR INPUT AS #1\n20 PRINT EOF(1);EOF(1)\n30 INPUT #1,A$\n40 PRINT A$;EOF(1)\n50 CLOSE #1:END';
  assert.equal(runApplicationBasic(source,files),' 0  0 \nHELLO-1 \n');
});

test('EOF recognizes an empty file and rejects an unopened channel', () => {
  const files=createBrowserFiles(); files.writeFile('EMPTY.TXT','');
  assert.equal(runApplicationBasic('10 OPEN "EMPTY.TXT" FOR INPUT AS #1:PRINT EOF(1):CLOSE #1',files),'-1 \n');
  assert.match(runApplicationBasic('10 PRINT EOF(1)',files),/ERROR/);
});

test('EOF on an output channel reports bad file mode 61', () => {
  const files=createBrowserFiles();
  const source='10 ON ERROR GOTO 100\n20 OPEN "OUT.DAT" FOR OUTPUT AS #1\n30 A=EOF(1):END\n100 PRINT ERR;ERL:END';
  assert.equal(runApplicationBasic(source,files),' 61  30 \n');
});

test('EOF distinguishes channel zero from an out-of-range channel', () => {
  for(const [channel,expected] of [[0,59],[256,5]]){
    const files=createBrowserFiles();files.writeFile('T.DAT','ABC');
    const source=`10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 A=EOF(${channel}):END\n100 PRINT ERR;ERL:END`;
    assert.equal(runApplicationBasic(source,files),` ${expected}  30 \n`);
  }
});

test('EOF truncates checked fractional channel numbers toward zero', () => {
  for(const [channel,expected] of [[-0.1,' 59  30 \n'],[0.9,' 59  30 \n'],[1.9,' 0 \n']]){
    const files=createBrowserFiles();files.writeFile('T.DAT','ABC');
    const source=`10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 PRINT EOF(${channel}):END\n100 PRINT ERR;ERL:END`;
    assert.equal(runApplicationBasic(source,files),expected);
  }
});
