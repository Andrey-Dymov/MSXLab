import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('INP and OUT delegate bytes to the supplied port device', () => {
  const ports=new Map();
  const m=createMachine({dialect:'msx',readPort:p=>ports.get(p)??255,writePort:(p,v)=>ports.set(p,v)});
  m.initialize();m.loadText('10 OUT 170,7:POKE &HC100,INP(170):POKE &HC1F0,1:END');
  m.run({maxStatements:100});
  assert.deepEqual([m.state.MEM[0xc1f0],m.state.MEM[0xc100]],[1,7]);
});

test('OUT explicitly reports an absent port model', () => {
  const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 OUT 170,7:END');
  assert.throws(()=>m.run({maxStatements:100}),/модель портов ввода-вывода не подключена/);
});

test('OUT rejects asynchronous devices rather than reporting a completed write', () => {
  const m=createMachine({dialect:'msx',writePort:()=>Promise.resolve(true)});
  m.initialize();m.loadText('10 OUT 170,7:END');
  assert.throws(()=>m.run({maxStatements:100}),/требуется синхронное устройство/);
});
