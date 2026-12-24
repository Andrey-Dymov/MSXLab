import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('CINT truncation, signed limits and overflow match PAL samples',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(`10 ON ERROR GOTO 300
20 POKE &HC100,128+CINT(.5)
30 POKE &HC101,128+CINT(-.5)
40 POKE &HC102,128+CINT(1.5)
50 POKE &HC103,128+CINT(-1.5)
60 A=CINT(32767):POKE &HC104,1+(A=32767)
70 A=CINT(32768):POKE &HC105,1
80 A=CINT(-32768):POKE &HC106,1+(A=-32768)
90 A=CINT(-32769):POKE &HC107,1
100 POKE &HC1F0,1:END
300 POKE &HC110+((ERL-20)/10),ERR:RESUME NEXT`);m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc108)),[128,128,129,127,0,1,0,1]);assert.deepEqual(Array.from(m.state.MEM.slice(0xc110,0xc118)),[0,0,0,0,0,6,0,6]);assert.equal(m.state.MEM[0xc1f0],1);
});
test('CINT works inside DEF FN with RND',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 DEF FNN(X)=CINT(RND(X)*14)*8+40\n20 POKE &HC100,FNN(1):END');m.run({maxStatements:1000});assert.doesNotMatch(m.getOutput(),/ERROR/);assert.ok(m.state.MEM[0xc100]>=40);
});
