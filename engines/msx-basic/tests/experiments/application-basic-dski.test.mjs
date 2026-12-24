import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('DSKI$ reads an attached 512-byte sector into the reserved RAM buffer', () => {
  const calls=[];
  const m=createMachine({dialect:'msx',getDiskSectorBufferAddress:()=>0xc300,readDiskSector:(drive,sector)=>{
    calls.push([drive,sector]);const bytes=new Uint8Array(512);bytes[0]=123;bytes[511]=45;return bytes;
  }});
  m.initialize();m.loadText([
    '10 P=0:A$=DSKI$(0,7):P=PEEK(&HF351)+256*PEEK(&HF352)',
    '20 POKE &HC100,LEN(A$):POKE &HC101,PEEK(P):POKE &HC102,PEEK(P+511)',
    '30 POKE &HC1F0,1:END',
  ].join('\n'));
  m.run({maxStatements:100});
  assert.deepEqual(calls,[[0,7]]);
  assert.deepEqual([m.state.MEM[0xc1f0],...m.state.MEM.slice(0xc100,0xc103)],[1,0,123,45]);
});

test('DSKI$ reports missing disk and reserved buffer explicitly', () => {
  const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 A$=DSKI$(0,0):END');
  assert.throws(()=>m.run({maxStatements:100}),/секторная модель диска или резервный буфер не подключены/);
});
