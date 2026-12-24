import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
function execute(source){const errors=[];const m=createMachine({dialect:'msx',reportError:e=>errors.push(e)});m.initialize();m.loadText(source);m.run({maxStatements:1000});return {m,errors};}
test('valid MSX high line numbers execute and GOTO in the documented range',()=>{
 const {m,errors}=execute(`10 GOTO 64000
64000 POKE &HC100,1:GOTO 65280
65280 POKE &HC101,1:GOTO 65500
65500 POKE &HC102,1:GOTO 65529
65529 POKE &HC103,1:END`);assert.equal(errors.length,0);assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc104)),[1,1,1,1]);
});
test('line above 65529 is rejected',()=>{const {errors}=execute('65530 END');assert.ok(errors.length);});
test('unhandled error reports a high BASIC line, not direct mode',()=>{
 const {errors}=execute('10 GOTO 65500\n65500 A=1/0');assert.equal(errors.at(-1)?.line,65500);
});
test('ON ERROR captures a high BASIC line in ERL',()=>{
 const {m,errors}=execute(`10 ON ERROR GOTO 100:GOTO 65500
100 POKE &HC100,ERR:POKE &HC101,ERL-65280:RESUME NEXT
65500 A=1/0:POKE &HC102,1:END`);assert.equal(errors.length,0);assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc103)),[11,220,1]);
});
test('DEF FN in a high numbered stored line is not direct mode',()=>{
 const {m,errors}=execute('10 GOTO 65500\n65500 DEF FNA(X)=X+1:POKE &HC100,FNA(1):END');assert.equal(errors.length,0);assert.equal(m.state.MEM[0xc100],2);
});
