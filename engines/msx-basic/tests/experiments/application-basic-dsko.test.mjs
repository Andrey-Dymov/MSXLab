import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('DSKO$ writes the actual reserved sector buffer through the host', () => {
  const writes=[];
  const m=createMachine({dialect:'msx',getDiskSectorBufferAddress:()=>0xc300,
    readDiskSector:()=>{const bytes=new Uint8Array(512);bytes[0]=123;return bytes;},
    writeDiskSector:(drive,sector,bytes)=>{writes.push({drive,sector,bytes});return true;},
  });
  m.initialize();m.loadText([
    '10 P=0:A$=DSKI$(0,1):P=PEEK(&HF351)+256*PEEK(&HF352)',
    '20 POKE P+511,77:DSKO$ 0,7:POKE &HC100,1:END',
  ].join('\n'));
  m.run({maxStatements:100});
  assert.equal(m.state.MEM[0xc100],1);assert.equal(writes.length,1);
  assert.equal(writes[0].drive,0);assert.equal(writes[0].sector,7);
  assert.equal(writes[0].bytes.length,512);assert.equal(writes[0].bytes[0],123);assert.equal(writes[0].bytes[511],77);
});

test('DSKO$ rejects an unprepared buffer', () => {
  const m=createMachine({dialect:'msx',writeDiskSector:()=>true});m.initialize();m.loadText('10 DSKO$ 0,7:END');
  assert.throws(()=>m.run({maxStatements:100}),/буфер не подготовлен/);
});
