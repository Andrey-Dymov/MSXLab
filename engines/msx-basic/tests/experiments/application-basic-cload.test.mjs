import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

const word=n=>[n&255,(n>>>8)&255];
function program() {
  const body=[0x98,32,0x0c,0x00,0xc1,44,0x0f,42,58,0x81];
  return Uint8Array.from([0xff,...word(0x8001+4+body.length+1),...word(10),...body,0,0,0]);
}

test('CLOAD loads a tokenized program from an explicit tape adapter', () => {
  let requested;
  const m=createMachine({dialect:'msx',readTapeProgram:name=>{requested=name;return program();}});
  m.initialize();m.loadText('10 A=7');m.processLine('CLOAD "HELLO"');
  assert.equal(requested,'HELLO');m.run({maxStatements:100});assert.equal(m.state.MEM[0xc100],42);
});

test('CLOAD without a tape adapter preserves the existing program', () => {
  const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 A=7');const before=m.saveText();
  assert.throws(()=>m.processLine('CLOAD'),/кассетный источник не подключён/);
  assert.equal(m.saveText(),before);
});
