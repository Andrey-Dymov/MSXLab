import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('VAL handles spaces within a numeric prefix and before trailing text', () => {
  assert.equal(runApplicationBasic('10 PRINT VAL("1 2");VAL("+ 12");VAL(" 12XYZ");VAL("  0012")'), ' 12  12  12  12 \n');
});

test('VAL recognizes MSX octal prefixes and rejects unknown radix prefixes', () => {
  assert.equal(runApplicationBasic('10 PRINT VAL("&O17");VAL("&o17");VAL("&O8");VAL("&O18");VAL("&O177");VAL("&O177777")'), ' 15  15  0  1  127 -1 \n');
  for(const arg of ['&17','&Z12','&']){
    const source=`10 ON ERROR GOTO 100\n20 A=VAL("${arg}"):END\n100 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),'ERROR 2  20 \n');
  }
  const overflow='10 ON ERROR GOTO 100\n20 A=VAL("&O200000"):END\n100 PRINT "ERROR";ERR;ERL:END';
  assert.equal(runApplicationBasic(overflow),'ERROR 6  20 \n');
});

test('VAL recognizes D/d exponents, partial exponents and signed mantissas', () => {
  assert.equal(runApplicationBasic('10 PRINT VAL("1D2");VAL("1d2");VAL("-.5D2");VAL("1D-2");VAL("2D+3");VAL("1D");VAL("1D+X")'),
    ' 100  100 -50  .01  2000  1  1 \n');
});

test('VAL reports overflow for radix numbers outside 16 bits', () => {
  for(const arg of ['&H10000','&B10000000000000000'])
    assert.match(runApplicationBasic(`10 PRINT VAL("${arg}")`),/Overflow in 10/);
});

test('VAL does not accept C-specific infinity, NaN or 0x literals', () => {
  assert.equal(runApplicationBasic('10 PRINT VAL("INF");VAL("NAN");VAL("0x10");VAL("  +0x2")'), ' 0  0  0  0 \n');
});
