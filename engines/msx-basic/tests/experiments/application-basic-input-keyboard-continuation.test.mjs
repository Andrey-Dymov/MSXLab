import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

function prepare(source, initial = []) {
  const keys = [...initial], consumed = [];
  const machine = createMachine({dialect:'msx',readChar() {
    if (!keys.length) return -1;
    const key = keys.shift(); consumed.push(key); return key;
  }});
  machine.initialize(); machine.loadText(source); machine.prepareRun();
  return {machine, keys, consumed};
}

test('INPUT$(1) waits for one key and resumes', () => {
  const {machine,keys}=prepare('10 A$=INPUT$(1):POKE &HC100,ASC(A$):END');
  assert.equal(machine.runSlice(20),false);
  assert.equal(machine.state.MEM[0xc100],0);
  keys.push('A'); machine.runSlice(100);
  assert.equal(machine.state.MEM[0xc100],65);
});

test('INPUT$(3) collects three separately delivered keys', () => {
  const {machine,keys}=prepare('10 A$=INPUT$(3):POKE &HC100,LEN(A$):POKE &HC101,ASC(MID$(A$,1,1)):POKE &HC102,ASC(MID$(A$,2,1)):POKE &HC103,ASC(MID$(A$,3,1)):END');
  assert.equal(machine.runSlice(20),false);
  keys.push('A'); assert.equal(machine.runSlice(20),false);
  keys.push('B'); assert.equal(machine.runSlice(20),false);
  assert.equal(machine.state.MEM[0xc100],0);
  keys.push('C'); machine.runSlice(100);
  assert.deepEqual([...machine.state.MEM.slice(0xc100,0xc104)],[3,65,66,67]);
});

test('an earlier INKEY$ side effect is not repeated on resume', () => {
  const {machine,keys,consumed}=prepare('10 A$=INKEY$+INPUT$(1):POKE &HC100,LEN(A$):POKE &HC101,ASC(MID$(A$,1,1)):POKE &HC102,ASC(MID$(A$,2,1)):END',['Z']);
  assert.equal(machine.runSlice(20),false);
  assert.deepEqual(consumed,['Z']);
  keys.push('A'); machine.runSlice(100);
  assert.deepEqual(consumed,['Z','A']);
  assert.deepEqual([...machine.state.MEM.slice(0xc100,0xc103)],[2,90,65]);
});
