import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('DEF USR registers the default and numbered entry points', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 DEF USR=&H156:DEF USR1=&H200\n20 POKE &HC100,1:END');
  m.run({maxStatements:100});
  assert.equal(m.state.MEM[0xc100],1);
  assert.equal(m.state.msxUsrAddresses.get(0),0x156);
  assert.equal(m.state.msxUsrAddresses.get(1),0x200);
});

test('registered USR explicitly rejects unavailable Z80 execution', () => {
  for(const name of ['USR','USR1']) {
    const m=createMachine({dialect:'msx'});m.initialize();
    m.loadText(`10 DEF ${name}=&H156\n20 A=${name}(0):END`);
    assert.throws(()=>m.run({maxStatements:100}),/машинного кода Z80 не поддерживается/);
  }
});

test('unregistered USR still reports MSX error 5', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 ON ERROR GOTO 100\n20 A=USR(0):END\n100 POKE &HC100,ERR:END');
  m.run({maxStatements:100});assert.equal(m.state.MEM[0xc100],5);
});
