import test from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { prepareStringCopy } from '../../src/rom/string-copy-prepare.mjs';

test('empty source leaves destination untouched and returns through stack', () => {
  const m = new Memory();
  m.write(0xe001,0x00); m.write(0xe002,0xe2);
  m.write(0xe100,0); m.write(0xe101,0x00); m.write(0xe102,0xe3);
  m.write(0xf000,0x34); m.write(0xf001,0x12);
  assert.deepEqual(prepareStringCopy(m,{a:5,b:2,de:0xe100,hl:0xe000,sp:0xf000,f:255}),
    {a:0,b:5,c:0,de:0xe300,hl:0xe201,f:0x44,pc:0x1234,sp:0xf002});
  assert.equal(m.read(0xeffe),0);assert.equal(m.read(0xefff),0xe1);
});
test('copies into selected one-based position and stops at requested length', () => {
  const m = new Memory();
  m.write(0xe001,0x00);m.write(0xe002,0xe2);
  m.write(0xe100,4);m.write(0xe101,0);m.write(0xe102,0xe3);
  for(let i=0;i<4;i++)m.write(0xe300+i,65+i);
  prepareStringCopy(m,{a:2,b:3,de:0xe100,hl:0xe000,sp:0xf000,f:0});
  assert.deepEqual([m.read(0xe202),m.read(0xe203),m.read(0xe204)],[65,66,0]);
});
