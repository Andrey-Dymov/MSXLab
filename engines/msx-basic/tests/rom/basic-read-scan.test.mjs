import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { readDataLineHeader } from '../../src/rom/basic-read-scan.mjs';

test('READ detects end of DATA and decodes the next line header', () => {
  const memory = new Memory();
  assert.deepEqual(readDataLineHeader(memory,0x8000),{ended:true});
  memory.write(0x8001,1);memory.write(0x8003,0x34);memory.write(0x8004,0x12);
  assert.deepEqual(readDataLineHeader(memory,0x8000),{ended:false,lineNumber:0x1234,textAddress:0x8004});
});
test('READ line header wraps addresses across 64 KiB', () => {
  const memory = new Memory();
  memory.write(0xffff,1);memory.write(1,0x78);memory.write(2,0x56);
  assert.deepEqual(readDataLineHeader(memory,0xfffe),{ended:false,lineNumber:0x5678,textAddress:2});
});
