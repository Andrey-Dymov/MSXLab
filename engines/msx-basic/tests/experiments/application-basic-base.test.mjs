import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('BASE reads documented initial MSX1 table addresses', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText([
    '10 POKE &HC100,-(BASE(0)=0):POKE &HC101,-(BASE(2)=2048)',
    '20 POKE &HC102,-(BASE(5)=6144):POKE &HC103,-(BASE(10)=6144)',
    '30 POKE &HC104,-(BASE(13)=6912):POKE &HC105,-(BASE(14)=14336)',
    '40 POKE &HC1F0,1:END',
  ].join('\n'));
  m.run({maxStatements:100});
  assert.deepEqual([m.state.MEM[0xc1f0],...m.state.MEM.slice(0xc100,0xc106)],[1,1,1,1,1,1,1]);
});

test('BASE table relocation is explicitly unsupported', () => {
  for(const statement of ['BASE(2)=4096','LET BASE(2)=4096']) {
    const m=createMachine({dialect:'msx'});m.initialize();m.loadText(`10 ${statement}:END`);
    assert.throws(()=>m.run({maxStatements:100}),/изменение адресов таблиц видеопамяти пока не поддерживается/);
  }
});
