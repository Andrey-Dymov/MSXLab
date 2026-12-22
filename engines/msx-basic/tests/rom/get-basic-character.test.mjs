import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { getBasicCharacter } from '../../src/rom/get-basic-character.mjs';

function setup(bytes) {
  const memory = new Memory();
  memory.write(0xff48, 0xc9);
  memory.write(0xf000, 0x23);
  memory.write(0xf001, 0xc1);
  bytes.forEach((value, i) => memory.write(0xe100 + i, value));
  return memory;
}
const registers = { a: 0xa5, f: 0, hl: 0xe100, bc: 0x1234, de: 0x5678, sp: 0xf000 };

test('$466A skips spaces and returns the first ASCII character', () => {
  const memory = setup([0x20, 0x20, 0x41]);
  const result = getBasicCharacter(memory, registers);
  assert.equal(result.a, 0x41);
  assert.equal(result.hl, 0xe102);
  assert.equal(result.pc, 0xc123);
});

test('$466A converts integer tokens into the internal token sequence', () => {
  const memory = setup([0x1b, 0]);
  const result = getBasicCharacter(memory, registers);
  assert.equal(result.a, 0x1b);
  assert.equal(result.hl, 0x46e6);
  assert.equal(memory.read(0xf66a), 10);
  assert.equal(memory.read(0xf669), 2);
});

test('$466A refuses to silently skip a non-default character hook', () => {
  const memory = setup([0x20, 0x41]);
  memory.write(0xff48, 0xc3);
  assert.throws(() => getBasicCharacter(memory, registers), /requires a machine hook/);
});

test('$4666 calls the supplied hook before advancing HL', () => {
  const memory = setup([0x30, 0x41]);
  memory.write(0xff48, 0xc3);
  const calls = [];
  const result = getBasicCharacter(memory, registers, {
    advance: true,
    onCharacterHook(machineMemory, state) {
      calls.push(state.hl);
      machineMemory.write(0xe101, 0x42);
    },
  });
  assert.deepEqual(calls, [0xe100]);
  assert.equal(result.hl, 0xe101);
  assert.equal(result.a, 0x42);
});
