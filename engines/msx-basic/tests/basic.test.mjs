import assert from 'node:assert/strict';
import test from 'node:test';
import { runBasic } from '../src/basic.mjs';

test('executes a numbered BASIC program with addition', () => {
  assert.equal(runBasic('10 PRINT 1+1\n20 END\n'), '2\n');
});

test('executes lines in numeric order and stops at END', () => {
  assert.equal(runBasic('30 END\n20 PRINT 2+3\n10 PRINT "HELLO"\n40 PRINT 8+1'), 'HELLO\n5\n');
});

test('replacing and deleting numbered lines changes the program', () => {
  assert.equal(runBasic('10 PRINT 1+1\n10 PRINT 3+4\n20 PRINT "removed"\n20\n30 PRINT 1+2'), '7\n3\n');
});

test('reports unsupported syntax instead of silently ignoring it', () => {
  assert.throws(() => runBasic('10 GOTO 10'), /Unsupported statement/);
  assert.throws(() => runBasic('10 PRINT 2*2'), /Unsupported expression/);
});
