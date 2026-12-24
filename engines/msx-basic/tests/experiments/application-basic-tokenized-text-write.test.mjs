import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeMsxKeyword, encodeMsxQuotedString, encodeMsxRem, encodeMsxData} from '../../src/experiments/application-basic/tokenized-text-write.mjs';
import {decodeMsxTokenizedLine} from '../../src/experiments/application-basic/msx-tokenized-line.mjs';

test('encodes explicitly selected primary and extended keywords', () => {
  assert.deepEqual([...encodeMsxKeyword('PRINT')], [0x91]);
  assert.deepEqual([...encodeMsxKeyword('MID$')], [0xff, 0x83]);
  assert.deepEqual([...encodeMsxKeyword('COLOR')], [0xbd]);
  assert.deepEqual([...encodeMsxKeyword('MKI$')], [0xff, 0xae]);
  assert.deepEqual([...encodeMsxKeyword('\\')], [0xfc]);
  assert.equal(decodeMsxTokenizedLine(encodeMsxKeyword('MID$')), 'MID$');
  assert.throws(() => encodeMsxKeyword('unknown'), RangeError);
});

test('encodes comment text as literal through the line end', () => {
  for (const comment of ['', ' TEXT: PRINT 1', ' Привет']) {
    assert.equal(decodeMsxTokenizedLine(encodeMsxRem(comment)), `REM${comment}`);
  }
  assert.throws(() => encodeMsxRem('line\nnext'), RangeError);
});

test('encodes DATA literally and rejects a line separator outside quotes', () => {
  const data = ' 1,"A:B",Привет';
  assert.equal(decodeMsxTokenizedLine(encodeMsxData(data)), `DATA${data}`);
  assert.throws(() => encodeMsxData('1:PRINT'), RangeError);
  assert.throws(() => encodeMsxData('"unfinished'), RangeError);
});

test('encodes quoted text without treating token bytes as keywords', () => {
  for (const text of ['', 'HELLO', 'Привет']) {
    assert.equal(decodeMsxTokenizedLine(encodeMsxQuotedString(text)), `"${text}"`);
  }
  assert.throws(() => encodeMsxQuotedString('a"b'), RangeError);
  assert.throws(() => encodeMsxQuotedString('a\nb'), RangeError);
});
