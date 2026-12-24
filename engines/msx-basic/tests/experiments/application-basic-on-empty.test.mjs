import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('ON GOTO accepts omitted positions and dispatches specified positions', () => {
  for (const [value, expected] of [[0,'NEXT'],[1,'SN ERROR'],[2,'SN ERROR'],[3,'THIRD'],[4,'SN ERROR'],[7,'SEVENTH'],[8,'NEXT']]) {
    const source=`10 ON ${value} GOTO ,,100,,,,200\n20 PRINT "NEXT":END\n100 PRINT "THIRD":END\n200 PRINT "SEVENTH":END`;
    assert.match(runApplicationBasic(source), new RegExp(expected));
  }
});

test('ON GOTO accepts a trailing comma when the selected position is present', () => {
  assert.match(runApplicationBasic('10 ON 1 GOTO 100,\n20 END\n100 PRINT "TARGET":END'), /TARGET/);
});
