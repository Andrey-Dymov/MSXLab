import test from 'node:test';
import assert from 'node:assert/strict';
import {formatMsxDoubleForDisplay} from '../../src/experiments/application-basic/msx-double-display.mjs';
import {decodeTokenizedProgram,inspectTokenizedProgramForDisplay} from '../../src/experiments/application-basic/tokenized-program.mjs';
import {cases} from '../fixtures/tokenized-basic/synthetic.mjs';
test('read-only decimal display retains double type without JS floating-point conversion',()=>{
 for(const [bytes,expected] of [
  [[0,0,0,0,0,0,0,0],'0#'],[[65,16,0,0,0,0,0,0],'1#'],
  [[193,16,0,0,0,0,0,0],'-1#'],[[64,16,0,0,0,0,0,0],'.1#'],
  [[66,16,0,0,0,0,0,0],'10#'],[[65,51,114,104,0,0,0,0],'3.37268#'],
  [[65,84,80,25,144,0,0,0],'5.450199#'],
  [[65,18,52,86,120,144,18,52],'1.2345678901234#'],
  [[193,18,52,86,120,144,18,52],'-1.2345678901234#'],
  [[58,16,0,0,0,0,0,0],'.0000001#']
 ]) assert.equal(formatMsxDoubleForDisplay(Uint8Array.from(bytes)),expected);
 assert.throws(()=>formatMsxDoubleForDisplay(Uint8Array.of(0,0,0,0,0,0,0,1)),/Unconfirmed/);
 assert.throws(()=>formatMsxDoubleForDisplay(Uint8Array.of(65,0xfa,0,0,0,0,0,0)),/BCD/);
});
test('display inspection is explicitly non-executable and ordinary import stays strict',()=>{
 const fixture=cases.find(x=>x.name==='double-bcd').bytes;
 const result=inspectTokenizedProgramForDisplay(fixture);
 assert.equal(result.executable,false);assert.match(result.source,/1\.2345678#/);
 assert.deepEqual(result.originalBytes,fixture);assert.notEqual(result.originalBytes,fixture);
 assert.throws(()=>decodeTokenizedProgram(fixture),/double-precision/);
});
