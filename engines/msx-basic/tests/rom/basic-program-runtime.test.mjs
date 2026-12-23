import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { BasicRuntimeBoundaryError, runBasicProgram } from '../../src/rom/basic-program-runtime.mjs';

test('reports unknown and unhandled BIOS boundaries with state', () => {
  const memory = new Memory();
  for (const pc of [0x1234, 0x00ba, 0x0020]) {
    assert.throws(() => runBasicProgram(memory, { pc, sp: 0xf000 }), error =>
      error instanceof BasicRuntimeBoundaryError && error.pc === pc && error.state.sp === 0xf000);
  }
});
