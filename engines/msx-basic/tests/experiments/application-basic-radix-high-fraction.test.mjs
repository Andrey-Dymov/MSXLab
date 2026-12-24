import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('radix functions match observed MSX upper unsigned fractions', () => {
  for (const fn of ['HEX$','OCT$','BIN$']) {
    assert.equal(runApplicationBasic(`10 PRINT ${fn}(65535.9):END`), '0\n');
    assert.equal(runApplicationBasic(`10 PRINT ${fn}(65535.06):END`), '0\n');
  }
  assert.equal(runApplicationBasic('10 PRINT HEX$(32768.06):END'), '8001\n');
  assert.equal(runApplicationBasic('10 PRINT HEX$(65535.04):END'), 'FFFF\n');
});

test('radix upper boundaries match the PAL observations', () => {
  const cases = [['32768.01',32768],['32768.04',32768],['32768.06',32769],
    ['65534.94',65535],['65534.96',65535],['65535.04',65535],['65535.06',0]];
  for (const [fn,base] of [['HEX$',16],['OCT$',8],['BIN$',2]]) {
    for (const [arg,number] of cases) {
      const expected=number.toString(base).toUpperCase()+'\n';
      assert.equal(runApplicationBasic(`10 PRINT ${fn}(${arg}):END`),expected,`${fn}(${arg})`);
    }
  }
});
