import test from 'node:test';
import assert from 'node:assert/strict';
import {lexMsxExpressionSubset} from '../../src/experiments/application-basic/tokenized-expression-subset.mjs';
import {writeExplicitMsxProgram} from '../../src/experiments/application-basic/tokenized-program-write.mjs';
import {parseTokenizedContainer} from '../../src/experiments/application-basic/tokenized-container.mjs';
import {decodeMsxTokenizedLine} from '../../src/experiments/application-basic/msx-tokenized-line.mjs';

test('encodes expression fragments in explicit statement context', () => {
  const parts = [{kind:'keyword',value:'PRINT'}, {kind:'syntax',value:' '}, ...lexMsxExpressionSubset('(A%+2)*3 AND 15')];
  const bytes = writeExplicitMsxProgram([{number:10,parts}]);
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'PRINT (A%+2)*3 AND 15');
});

test('rejects unsupported literals and names', () => {
  for (const text of ['1.5', '40000', 'LONGNAME', '"unfinished']) assert.throws(() => lexMsxExpressionSubset(text));
});
