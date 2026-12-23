import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

test('PRINT output leaves non-default free and finish hooks to the machine', () => {
  const memory = new Memory();
  for (const pc of [0x4a89,0x667b,0x4aff]) {
    const state = {pc, a: 3, f: 0, bc: 0x1234, de: 0xe200, hl: 0xe100, sp: 0xf000};
    const before = memory.buffer(0xc000,0x4000).slice();
    assert.deepEqual(continueBasicExpression(memory,state),state);
    assert.deepEqual(memory.buffer(0xc000,0x4000),before);
  }
});
