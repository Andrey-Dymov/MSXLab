import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bootBasicToInit32 } from '../../src/rom/basic-boot-to-init32.mjs';

test('BASIC boot requires the actual startup entry and a bounded positive step limit', () => {
  assert.throws(() => bootBasicToInit32(null, { pc: 0x7c75 }, null), /\$7C76/);
  assert.throws(() => bootBasicToInit32(null, { pc: 0x7c76 }, null, { maxSteps: 0 }), /step limit/);
  assert.throws(() => bootBasicToInit32(null, { pc: 0x7c76 }, null, { maxSteps: Infinity }), /step limit/);
});
