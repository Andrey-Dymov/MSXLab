import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('DSKF asks the attached disk model for free clusters', () => {
  const drives=[];
  const m=createMachine({dialect:'msx',getDiskFreeClusters:drive=>{drives.push(drive);return 123;}});
  m.initialize();m.loadText('10 POKE &HC100,DSKF(0):POKE &HC101,DSKF(1):POKE &HC1F0,1:END');
  m.run({maxStatements:100});
  assert.deepEqual(drives,[0,1]);assert.deepEqual([m.state.MEM[0xc1f0],m.state.MEM[0xc100],m.state.MEM[0xc101]],[1,123,123]);
});

test('DSKF reports an absent disk model instead of inventing free space', () => {
  const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 A=DSKF(0):END');
  assert.throws(()=>m.run({maxStatements:100}),/модель свободного места диска не подключена/);
});
