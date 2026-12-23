import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicSmallEntries } from '../../src/rom/basic-small-entries.mjs';

test('INP yields for a port adapter without losing the evaluated address', () => {
  const memory = new Memory();
  const input = {pc:0x4004, hl:0x1234, bc:0, de:0, a:0, f:1, sp:0xf000};
  const pending = stepBasicSmallEntries(memory, input);
  assert.equal(pending.pc,0x4006);
  assert.equal(pending.bc,0x1234);
  const completed = stepBasicSmallEntries(memory, pending, {input: port => { assert.equal(port,0x1234); return 0x80; }});
  assert.equal(completed.pc,0x4fcf);
  assert.equal(completed.a,0x80);
  assert.equal(completed.f,0x81);
});
