import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { BasicRuntimeBoundaryError, runBasicProgram } from '../../src/rom/basic-program-runtime.mjs';

test('reports unknown and unhandled BIOS boundaries with state', () => {
  const memory = new Memory();
  for (const pc of [0x1234, 0x00ba, 0x0020, 0x0028, 0x0018, 0x014a, 0x004a, 0x004d, 0x005f]) {
    assert.throws(() => runBasicProgram(memory, { pc, sp: 0xf000 }), error =>
      error instanceof BasicRuntimeBoundaryError && error.pc === pc && error.state.sp === 0xf000);
  }
});

test('rejects invalid source and buffer without changing memory', async () => {
  const { loadBasicSourceLine } = await import('../../src/rom/basic-program-runtime.mjs');
  const memory = new Memory();
  assert.throws(() => loadBasicSourceLine(memory, 'é', { sp: 0xf000 }, { bufferAddress: 0xe100 }), RangeError);
  assert.throws(() => loadBasicSourceLine(memory, '10 PRINT 1', { sp: 0xf000 }, { bufferAddress: 0xfffe }), RangeError);
  assert.equal(memory.read(0xe100), 0);
});
