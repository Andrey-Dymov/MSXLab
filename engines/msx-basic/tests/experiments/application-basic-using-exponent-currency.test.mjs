import test from 'node:test';
import assert from 'node:assert/strict';
import {parseUsingFormat,formatUsingNumberField} from '../../src/experiments/application-basic/port6502/msx-using-format.mjs';
test('PRINT USING exponent fields support star and currency prefixes',()=>{
 for(const [format,positive,negative] of [['**##.##^^^^','*123.40E-01','-123.40E-01'],['$$##.##^^^^','$123.40E-01','%-$123.40E-01'],['**$##.##^^^^','$1234.00E-02','%-$1234.00E-02']]){
  const field=parseUsingFormat(format)[0];assert.equal(formatUsingNumberField(field,12.34),positive);assert.equal(formatUsingNumberField(field,-12.34),negative);
 }
});
