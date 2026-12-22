import assert from 'node:assert/strict';
import test from 'node:test';
import { implicationWord } from '../../src/rom/implication-word.mjs';

test('$4FB7 applies integer implication to both bytes', () => {
  assert.deepEqual(implicationWord(0, 0, 0, 0), { a: 255, l: 255, f: 0x7e });
  assert.deepEqual(implicationWord(0, 0, 255, 255), { a: 0, l: 0, f: 0x96 });
  assert.equal(implicationWord(0x55, 0x12, 0xaa, 0x78).l, 0x97);
});

test('$4FB7 accepts only byte register values', () => {
  assert.throws(() => implicationWord(-1, 0, 0, 0), RangeError);
  assert.throws(() => implicationWord(0, 0, 256, 0), RangeError);
});
