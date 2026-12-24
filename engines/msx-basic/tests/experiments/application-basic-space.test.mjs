import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
function execute(src) {const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();m.loadText(src);m.run({maxStatements:100});return m.getOutput();}
test('SPACE$ produces requested spaces in PRINT and LEN',()=>{
 const out=execute('10 PRINT "<";SPACE$(3);">";LEN(SPACE$(3));LEN(SPACE$(0)):END');
 assert.doesNotMatch(out,/ERROR/);assert.match(out,/< {3}>\s*3\s*0/);
});
test('SPACE$ boundary lengths and error codes match MSX',()=>{
 for(const [count,expected] of [[-1,/ERROR\s*5\s+20/],[0,/\s0\s/],[1,/\s1\s/],[256,/ERROR\s*5\s+20/]]){
  const source=`10 ON ERROR GOTO 100\n20 PRINT LEN(SPACE$(${count})):END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.match(execute(source),expected);
 }
});
test('SPACE$ truncates checked fractional lengths before range validation',()=>{
 for(const [count,expected] of [[-0.1,/\s0\s/],[0.9,/\s0\s/],[255.9,/\s255\s/],[256.1,/ERROR\s*5\s+20/]]){
  const source=`10 ON ERROR GOTO 100\n20 PRINT LEN(SPACE$(${count})):END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.match(execute(source),expected);
 }
});
test('SPACE$ rejects out-of-range arguments',()=>{
 for(const n of [-1,256])assert.match(execute(`10 PRINT SPACE$(${n}):END`),/ERROR/);
});
