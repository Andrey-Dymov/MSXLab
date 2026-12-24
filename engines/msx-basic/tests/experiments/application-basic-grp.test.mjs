import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createCharset} from '../../src/experiments/application-basic/charset.mjs';

function run(source) {
  const machine=createMachine({dialect:'msx'}); machine.initialize(); machine.clearOutput();
  machine.loadText(source); machine.run({maxStatements:1000}); return machine;
}

test('OPEN GRP without FOR and PRINT# draws character patterns to SCREEN 2 VRAM', () => {
  const m=run('10 SCREEN 2:OPEN "GRP:" AS #1:PSET (16,24),4:PRINT #1,"A";:END');
  assert.doesNotMatch(m.getOutput(),/ERROR/);
  assert.deepEqual(m.state.graphicsCursor,{x:24,y:24});
  const font=createCharset();
  for(let row=0;row<8;row++) {
    const addr=(3*256)+16+row, expected=font.read(65,row);
    assert.equal(m.state.msxVideo.read(addr),expected,`pattern row ${row}`);
    if(expected) assert.equal(m.state.msxVideo.read(addr+0x2000),0xf4,`color row ${row}`);
  }
});
test('GRP supports FOR OUTPUT, cursor progression and BASIC newline', () => {
  const m=run('10 SCREEN 2:OPEN "GRP:" FOR OUTPUT AS #1:PSET (16,24),4:PRINT #1,"AB";:END');
  assert.doesNotMatch(m.getOutput(),/ERROR/);assert.deepEqual(m.state.graphicsCursor,{x:32,y:24});
  const n=run('10 SCREEN 2:OPEN "GRP:" AS #1:PSET (16,24),4:PRINT #1,"A":END');
  assert.deepEqual(n.state.graphicsCursor,{x:0,y:32});
});
test('GRP space advances without changing VRAM', () => {
  const before=run('10 SCREEN 2:PSET (16,24),4:END');
  const after=run('10 SCREEN 2:OPEN "GRP:" AS #1:PSET (16,24),4:PRINT #1," ";:END');
  assert.deepEqual(after.state.graphicsCursor,{x:24,y:24});
  assert.deepEqual(after.state.msxVideo.chip.vram,before.state.msxVideo.chip.vram);
});
test('GRP PRINT# leaves normal screen column and normal file channels usable', () => {
  const m=run('10 SCREEN 2:OPEN "GRP:" AS #1:PRINT #1,"A";:CLOSE #1:PRINT "OK":END');
  assert.match(m.getOutput(),/OK/);
});
