import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

test('RUN cleanup yields to printer BIOS when output is pending', () => {
  const memory = new Memory();
  memory.write(0xf415, 5);
  memory.write(0xf000, 0x17);
  memory.write(0xf001, 0x64);
  const result = continueBasicExpression(memory, {pc:0x7304, sp:0xf000, hl:0, bc:0, de:0, a:0, f:0});
  assert.equal(result.pc, 0x00a5);
  assert.equal(result.a, 13);
  assert.equal(memory.read(0xf416), 0);
});
