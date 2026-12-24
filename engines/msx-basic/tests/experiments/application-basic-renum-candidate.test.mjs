import test from 'node:test';
import assert from 'node:assert/strict';
import {TOKENS as T} from '../../src/experiments/application-basic/port6502/tables.mjs';
import {buildRenumCandidate} from '../../src/experiments/application-basic/port6502/msx-renum-candidate.mjs';
const b=(...items)=>Uint8Array.from(items.flatMap(item=>typeof item==='string'?[...item].map(c=>c.charCodeAt(0)):[item]));

test('RENUM constructs a linked candidate without changing source',()=>{
 const lines=[{number:12,body:b(T.GOTOTK,' 34')},{number:34,body:b(T.REMTK,' X')}];
 const first=lines[0].body.slice();
 const result=buildRenumCandidate(lines,{start:100,from:null,increment:10},{startAddress:0x8000,maxEndAddress:0x9000});
 assert.deepEqual([...result.mapping],[[12,100],[34,110]]);
 assert.deepEqual(lines[0].body,first);assert.deepEqual(result.missing,[]);
 assert.equal(result.image[0]|result.image[1]<<8,0x800a);
 assert.equal(result.image[2]|result.image[3]<<8,100);
});

test('RENUM rejects insufficient candidate memory without touching input',()=>{
 const lines=[{number:12,body:b(T.GOTOTK,' 12')}],before=lines[0].body.slice();
 assert.throws(()=>buildRenumCandidate(lines,{start:10,from:null,increment:10},{startAddress:0x8000,maxEndAddress:0x8003}),RangeError);
 assert.deepEqual(lines[0].body,before);
});

test('RENUM candidate reports unsupported target forms rather than hiding them',()=>{
 const lines=[{number:12,body:b(T.RESTOREK,' 34')},{number:34,body:b(T.REMTK,' X')}];
 const result=buildRenumCandidate(lines,{start:100,from:null,increment:10},{startAddress:0x8000,maxEndAddress:0x9000});
 assert.deepEqual(result.blockers.map(x=>x.kind),['unclassified-line-target']);
 assert.equal(result.blockers[0].line,12);
});
