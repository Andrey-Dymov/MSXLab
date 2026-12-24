import test from 'node:test';
import assert from 'node:assert/strict';
import {writeExplicitMsxProgram} from '../../src/experiments/application-basic/tokenized-program-write.mjs';
import {parseTokenizedContainer} from '../../src/experiments/application-basic/tokenized-container.mjs';
import {decodeMsxTokenizedLine} from '../../src/experiments/application-basic/msx-tokenized-line.mjs';

test('writes a program described by explicit token fragments', () => {
  const bytes = writeExplicitMsxProgram([
    {number: 10, parts: [{kind:'keyword',value:'PRINT'}, {kind:'syntax',value:' '}, {kind:'string',value:'X'}]},
    {number: 20, parts: [{kind:'keyword',value:'GOTO'}, {kind:'syntax',value:' '}, {kind:'line',value:10}]},
  ]);
  const parsed = parseTokenizedContainer(bytes);
  assert.deepEqual(parsed.lines.map(line => line.number), [10, 20]);
  assert.deepEqual(parsed.lines.map(line => decodeMsxTokenizedLine(line.body)), ['PRINT "X"', 'GOTO 10']);
});

test('rejects unknown fragments and trailing fragments after REM', () => {
  assert.throws(() => writeExplicitMsxProgram([{number:10,parts:[{kind:'unknown'}]}]), TypeError);
  assert.throws(() => writeExplicitMsxProgram([{number:10,parts:[{kind:'rem',value:'x'},{kind:'integer',value:1}]}]), RangeError);
});
