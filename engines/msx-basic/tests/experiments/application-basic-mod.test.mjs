import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

function run(source) {
  const machine=createMachine({dialect:'msx'}); machine.initialize(); machine.clearOutput();
  machine.loadText(source); machine.run({maxStatements:1000}); return machine.getOutput();
}

test('MOD integer remainder with signed and fractional operands', () => {
  const out=run('10 PRINT 5 MOD 3;-7 MOD 3;7 MOD -3;7.9 MOD 2.9:END');
  assert.match(out,/2\s+-1\s+1\s+1/); assert.doesNotMatch(out,/ERROR/);
});
test('MOD precedence follows integer division and precedes addition', () => {
  const out=run(String.raw`10 PRINT 8 MOD 3\2;8\3 MOD 2;1+8 MOD 3;8 MOD 3*2:END`);
  assert.match(out,/0\s+0\s+3\s+2/); assert.doesNotMatch(out,/ERROR/);
});
test('MOD detects zero divisor and integer overflow', () => {
  const out=run(`10 ON ERROR GOTO 100
20 A=1 MOD 0:PRINT "BAD"
30 A=32768 MOD 2:PRINT "BAD"
40 END
100 PRINT ERR;ERL:RESUME NEXT`);
  assert.match(out,/11\s+20/); assert.match(out,/6\s+30/);
});
test('MOD program matches the MSX1 PAL ROM observation', () => {
  const source=String.raw`10 POKE &HC100,5 MOD 3
20 POKE &HC101,128+(-7 MOD 3)
30 POKE &HC102,7 MOD -3
40 POKE &HC103,7.9 MOD 2.9
50 POKE &HC104,128+(-7.9 MOD 2.9)
60 POKE &HC105,8 MOD 3\2
70 POKE &HC106,8\3 MOD 2
71 POKE &HC107,1+8 MOD 3
72 POKE &HC108,8 MOD 3*2
80 ON ERROR GOTO 200
90 A=1 MOD 0:POKE &HC109,99
100 A=32768 MOD 2:POKE &HC10A,99
110 A=-32768 MOD -1:POKE &HC10B,1
120 A=32767.9 MOD 2:POKE &HC10C,1
130 A=-32768.9 MOD 3:POKE &HC10D,1
140 POKE &HC1F0,1:END
200 POKE &HC110+((ERL-90)/10),ERR:RESUME NEXT`;
  const m=createMachine({dialect:'msx'});m.initialize();m.loadText(source);m.run({maxStatements:1000});
  assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc10e)),[2,127,1,1,127,0,0,3,2,99,99,1,1,1]);
  assert.deepEqual(Array.from(m.state.MEM.slice(0xc110,0xc115)),[11,6,0,0,0]);
  assert.equal(m.state.MEM[0xc1f0],1);
});
