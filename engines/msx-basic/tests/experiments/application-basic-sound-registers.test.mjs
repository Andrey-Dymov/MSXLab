import test from 'node:test';
import assert from 'node:assert/strict';
import {createMsxSound} from '../../src/experiments/application-basic/port6502/msx-sound.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

// Parser-service fixture: these tests observe registers only; no audio is made.
function fixture(values, separator=44) {
  let index=0, position=separator;
  const events=[];
  const services={
    FRMEVL_C() { return values[index++]; },
    CHRGOT() { return position; }, CHRGET() { position=0; },
    expr_require_end() { if (position!==0) throw new Error('syntax'); },
    FCERR() { throw new Error('illegal function call'); },
    SNERR() { throw new Error('syntax'); },
  };
  const sound=createMsxSound({services,onWrite(event) { events.push(event); }});
  return {sound,events};
}

test('SOUND writes evaluated bytes to the selected PSG register', () => {
  // Isolated commands from locally stored Jumper-XLN and captaink programs.
  for (const [register,value] of [[9,28],[2,14],[6,245],[13,10]]) {
    const {sound,events}=fixture([register,value]); sound.execute();
    assert.equal(sound.psg.registers[register],value);
    assert.deepEqual([events[0].register,events[0].value],[register,value]);
  }
});

test('SOUND protects PSG I/O directions in register 7', () => {
  for(const [input,expected] of [[0,128],[62,190],[255,191]]) {
    const {sound,events}=fixture([7,input]);sound.execute();
    assert.equal(sound.psg.registers[7],expected);
    assert.equal(events[0].value,expected);
  }
});

test('SOUND rejects registers 14–15, invalid bytes and missing commas', () => {
  for(const args of [[14,0],[15,0],[-1,0],[1,256],[1,-1]]) {
    const {sound,events}=fixture(args);
    assert.throws(()=>sound.execute(),/illegal function call/);
    assert.equal(events.length,0);
  }
  const {sound,events}=fixture([1,0],0);
  assert.throws(()=>sound.execute(),/syntax/);
  assert.equal(events.length,0);
});
test('BASIC SOUND dispatch writes registers and notifies the host', () => {
  const events=[];const m=createMachine({dialect:'msx',soundRegister:e=>events.push([e.register,e.value])});
  m.initialize();m.loadText('10 SOUND 7,255:SOUND 8,12:END');m.run();
  assert.deepEqual(events,[[7,191],[8,12]]);
  assert.equal(m.state.msxPsg.registers[8],12);
});
test('SOUND supports corpus binary/hex literals and variable values', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 VA=7:SOUND 8,&B11000:SOUND 0,&HAC:SOUND 9,VA:END');m.run();
  assert.equal(m.state.msxPsg.registers[8],24);assert.equal(m.state.msxPsg.registers[0],172);assert.equal(m.state.msxPsg.registers[9],7);
});
