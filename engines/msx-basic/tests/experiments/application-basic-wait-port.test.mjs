import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('WAIT yields while the host port mask is clear and resumes later', () => {
  let value=0, reads=0;
  const m=createMachine({dialect:'msx',readPort:port=>{assert.equal(port,12);reads++;return value;}});
  m.initialize();m.loadText('10 WAIT 12,1\n20 POKE &HC100,7:END');m.prepareRun();
  assert.equal(m.runSlice(5),false);assert.equal(m.state.MEM[0xc100],0);assert.ok(reads>1);
  value=1;m.runSlice(100);assert.equal(m.state.MEM[0xc100],7);
});

test('WAIT applies the optional XOR mask before testing the port', () => {
  let value=1;
  const m=createMachine({dialect:'msx',readPort:()=>value});
  m.initialize();m.loadText('10 WAIT 12,1,1\n20 POKE &HC100,9:END');m.prepareRun();
  assert.equal(m.runSlice(5),false);value=0;m.runSlice(100);assert.equal(m.state.MEM[0xc100],9);
});

test('WAIT reports an absent port model instead of reading RAM', () => {
  const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 WAIT 12,1:END');
  assert.throws(()=>m.run({maxStatements:100}),/модель портов ввода-вывода не подключена/);
});
