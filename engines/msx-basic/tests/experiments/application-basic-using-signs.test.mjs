import test from 'node:test';
import assert from 'node:assert/strict';
import {parseUsingFormat,formatUsingValues} from '../../src/experiments/application-basic/port6502/msx-using-format.mjs';
test('PRINT USING handles sign boundaries and star fill',()=>{
 for(const [format,pos,neg] of [['+###-',' +12-',' -12-'],['+###+',' +12+',' -12+'],['##-#','12 ','12-'],['##+#','12+','12-'],['+**##','**+12','**-12'],['**##+','**12+','**12-']]){
  const parts=parseUsingFormat(format);assert.ok(parts,format);assert.equal(String.fromCharCode(...formatUsingValues(parts,[12])),pos);assert.equal(String.fromCharCode(...formatUsingValues(parts,[-12])),neg);
 }
});
