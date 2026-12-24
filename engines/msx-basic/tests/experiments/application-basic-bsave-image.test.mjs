import test from 'node:test';
import assert from 'node:assert/strict';
import {createBsaveImage} from '../../src/experiments/application-basic/port6502/msx-bsave-image.mjs';
import {parseBloadScreen} from '../../src/experiments/application-basic/port6502/msx-bload.mjs';
test('FE image stores inclusive addresses, explicit execution address and ordered bytes',()=>{
 const visited=[];
 const image=createBsaveImage({start:0x100,end:0x102,execute:0x3456,readByte:address=>{visited.push(address);return [0xa1,0xb2,0xc3][address-0x100];}});
 assert.deepEqual([...image],[0xfe,0,1,2,1,0x56,0x34,0xa1,0xb2,0xc3]);
 assert.deepEqual(visited,[0x100,0x101,0x102]);
 const loaded=parseBloadScreen(image);assert.equal(loaded.start,0x100);assert.equal(loaded.end,0x102);assert.equal(loaded.executionAddress,0x3456);assert.deepEqual([...loaded.data],[0xa1,0xb2,0xc3]);
});
test('FE image rejects invalid ranges, execution address and non-byte data',()=>{
 assert.throws(()=>createBsaveImage({start:2,end:1,execute:0,readByte:()=>0}),RangeError);
 assert.throws(()=>createBsaveImage({start:0,end:0,readByte:()=>0}),RangeError);
 assert.throws(()=>createBsaveImage({start:0,end:0,execute:0,readByte:()=>256}),RangeError);
});
