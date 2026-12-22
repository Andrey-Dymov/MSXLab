import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { dispatchFileError } from '../../src/rom/file-error-dispatch.mjs';
test('closed channel selects its error and clears file flags',()=>{const m=new Memory();m.write(0xf87c,7);m.write(0xfcae,8);const s=dispatchFileError(m,{pc:0x6e77,bc:0x1234,de:0x5678,a:9,f:255});assert.deepEqual(s,{pc:0x406f,bc:0x3a1e,de:0x563b,a:0,f:0x44});assert.equal(m.read(0xf87c),0);assert.equal(m.read(0xfcae),0);});
test('last entry preserves BC',()=>{const m=new Memory();const s=dispatchFileError(m,{pc:0x6e86,bc:0x1234,de:0xffff});assert.equal(s.bc,0x1234);assert.equal(s.de,0xff3a);});
test('unknown entry is rejected',()=>assert.throws(()=>dispatchFileError(new Memory(),{pc:0x6e6c,bc:0,de:0}),RangeError));
