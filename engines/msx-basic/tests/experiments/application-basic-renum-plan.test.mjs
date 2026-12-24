import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRenumParameters,planRenum} from '../../src/experiments/application-basic/port6502/msx-renum-plan.mjs';

test('RENUM plans default, partial and omitted parameters',()=>{
 assert.deepEqual([...planRenum([12,34,56],parseRenumParameters())],[[12,10],[34,20],[56,30]]);
 assert.deepEqual([...planRenum([12,34,56],parseRenumParameters('20,34'))],[[12,12],[34,20],[56,30]]);
 assert.deepEqual([...planRenum([12,34,56],parseRenumParameters('0,,1'))],[[12,0],[34,1],[56,2]]);
 assert.deepEqual([...planRenum([12,34,56],parseRenumParameters('100,35,20'))],[[12,12],[34,34],[56,100]]);
});

test('RENUM rejects ambiguous syntax, reordering and line number overflow',()=>{
 assert.throws(()=>parseRenumParameters('10,'),SyntaxError);
 assert.throws(()=>planRenum([10,20,30],parseRenumParameters('15,30')),RangeError);
 assert.throws(()=>planRenum([10,20],parseRenumParameters('65529,,10')),RangeError);
});
