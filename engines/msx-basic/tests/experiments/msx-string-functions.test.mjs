import { test } from 'node:test';
import { deepStrictEqual, equal, throws } from 'node:assert/strict';
import { msxSpace, msxString, msxInstr, MsxIllegalFunctionCall } from '../../src/experiments/application-basic/port6502/msx-string-functions.mjs';

const b = (...values) => Uint8Array.from(values);

test('SPACE$ and STRING$ produce byte strings', () => {
  deepStrictEqual(msxSpace(3), b(32, 32, 32));
  deepStrictEqual(msxString(3, b(65, 66)), b(65, 65, 65));
  deepStrictEqual(msxString(2, 0), b(0, 0));
  equal(msxSpace(255).length, 255);
  throws(() => msxSpace(256), MsxIllegalFunctionCall);
  throws(() => msxString(1, b()), MsxIllegalFunctionCall);
});

test('INSTR uses one-based positions and searches bytes', () => {
  const source = b(65, 0, 65, 66);
  equal(msxInstr(source, b(65)), 1);
  equal(msxInstr(source, b(65), 2), 3);
  equal(msxInstr(source, b(0, 65)), 2);
  equal(msxInstr(source, b(66, 65)), 0);
  equal(msxInstr(source, b(), 3), 3);
  equal(msxInstr(b(), b()), 0);
  equal(msxInstr(source, b(), 5), 0);
  throws(() => msxInstr(source, b(65), 0), MsxIllegalFunctionCall);
});
