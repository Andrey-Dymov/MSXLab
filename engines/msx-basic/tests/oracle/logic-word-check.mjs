import assert from 'node:assert/strict';
import { probeRoutine } from './rom-probe.mjs';
import { orWord, andWord, xorWord } from '../../src/rom/logic-word.mjs';

const values = [];
for (let h = 0; h < 256; h++) {
  for (const d of [0, 1, 0x55, 0x7f, 0x80, 0xaa, 0xfe, 0xff]) {
    values.push((h << 8) | d);
  }
}
for (const [address, operation] of [[0x4f91, orWord], [0x4f9b, andWord], [0x4fa5, xorWord]]) {
  const results = await probeRoutine({ address, values, inputRegisters: true, initialFlags: [0, 0x55, 0xaa, 0xff] });
  for (const result of results) {
    const h = result.input >>> 8;
    const d = result.input & 0xff;
    const context = `ROM $${address.toString(16)}, H=$${h.toString(16)}, D=$${d.toString(16)}, F=$${result.initialFlags.toString(16)}`;
    assert.deepEqual(operation(h, 0x10, d, 0x78), { a: result.a, l: result.hl & 0xff, f: result.f }, context);
    assert.deepEqual({ b: result.b, c: result.c, de: result.de, h: result.hl >>> 8, ix: result.ix, iy: result.iy, sp: result.sp },
      { b: 0x12, c: 0x34, de: (d << 8) | 0x78, h, ix: 0x9abc, iy: 0xdef0, sp: 0xf002 }, context);
    assert.deepEqual(result.ramChanges, [], context);
  }
  console.log(`ROM $${address.toString(16)}: ${results.length} H/D/F cases matched A/L/F and preserved registers and 16 KiB RAM`);
}
