import test from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { executeBiosKeyInterrupt } from '../../src/core/bios-keyint-chain.mjs';

test('KEYINT exposes hooks and restores a non-VDP interrupt without inventing their behavior', () => {
  const memory = new Memory();
  memory.write(0xf000, 0x34); memory.write(0xf001, 0x12);
  const initial = { pc: 0x0038, sp: 0xf000, hl: 0x3456, de: 0xabcd, bc: 0x1234,
    a: 0x55, f: 0x81, af2: 0xa1b2, bc2: 0xc3d4, de2: 0xe5f6, hl2: 0x789a,
    ix: 0x1357, iy: 0x2468, iff1: false, iff2: false };
  let result = executeBiosKeyInterrupt(memory, initial);
  assert.equal(result.boundary, 'H.KEYI');
  let state = result.state;
  state.pc = memory.read(state.sp) | (memory.read(state.sp + 1) << 8);
  state.sp += 2;
  result = executeBiosKeyInterrupt(memory, state);
  assert.equal(result.boundary, 'vdp-status');
  let reads = 0;
  result = executeBiosKeyInterrupt(memory, result.state, { readStatus: () => { reads++; return 0; } });
  assert.equal(result.boundary, 'returned');
  assert.equal(reads, 1);
  assert.deepEqual(result.state, { ...initial, pc: 0x1234, sp: 0xf002, iff1: true, iff2: true });
});
