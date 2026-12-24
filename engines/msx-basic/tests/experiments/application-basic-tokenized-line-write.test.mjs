import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeMsxSyntax, assembleMsxTokenizedLine} from '../../src/experiments/application-basic/tokenized-line-write.mjs';
import {encodeMsxKeyword, encodeMsxQuotedString} from '../../src/experiments/application-basic/tokenized-text-write.mjs';
import {encodeMsxUnsignedInteger} from '../../src/experiments/application-basic/tokenized-numeric-write.mjs';
import {decodeMsxTokenizedLine} from '../../src/experiments/application-basic/msx-tokenized-line.mjs';

test('assembles explicitly encoded tokens and syntax', () => {
  const body = assembleMsxTokenizedLine([encodeMsxKeyword('PRINT'), encodeMsxSyntax(' '), encodeMsxQuotedString('X'), encodeMsxSyntax(';'), encodeMsxUnsignedInteger(256)]);
  assert.equal(decodeMsxTokenizedLine(body), 'PRINT "X";256');
});

test('rejects invalid fragments and syntax', () => {
  assert.throws(() => encodeMsxSyntax('"'), RangeError);
  assert.throws(() => assembleMsxTokenizedLine([[1]]), TypeError);
  assert.throws(() => assembleMsxTokenizedLine([Uint8Array.of(0xff)]));
});
