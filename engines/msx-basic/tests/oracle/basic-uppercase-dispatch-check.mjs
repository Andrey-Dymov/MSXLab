import assert from 'node:assert/strict';
import { probeRoutine } from './rom-probe.mjs';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

// Different inputs at A and (HL) distinguish the two overlapping ROM entries.
const values = [0, 0x40, 0x41, 0x5a, 0x60, 0x61, 0x7a, 0x7b, 0xff];
for (const address of [0x4ea9, 0x4eaa]) {
  const results = await probeRoutine({ address, values, initialFlags: [0, 0x55, 0xaa, 0xff], memoryInputXor: 0x20, completeInstruction: true });
  for (const result of results) {
    const memory = new Memory();
    memory.write(0xe100, result.input ^ 0x20);
    memory.write(0xf000, 0x23); memory.write(0xf001, 0xc1);
    const before = Uint8Array.from(memory.buffer(0xc000, 0x4000));
    const actual = continueBasicExpression(memory, {pc:address, a:result.input, f:result.initialFlags, bc:0x1234, de:0x5678, hl:0xe100, sp:0xf000}, {stopAt:[0xc123]});
    assert.deepEqual(actual, {pc:0xc123, a:result.a, f:result.f, bc:0x1234, de:0x5678, hl:0xe100, sp:0xf002}, `entry ${address.toString(16)}, input ${result.input}`);
    assert.deepEqual(memory.buffer(0xc000, 0x4000), before);
    assert.deepEqual(result.ramChanges, []);
    assert.deepEqual([result.b,result.c,result.de,result.hl,result.ix,result.iy,result.sp],[0x12,0x34,0x5678,0xe100,0x9abc,0xdef0,0xf002]);
  }
  console.log(`ROM uppercase dispatch $${address.toString(16)}: ${results.length} mismatched A/(HL) cases matched`);
}
