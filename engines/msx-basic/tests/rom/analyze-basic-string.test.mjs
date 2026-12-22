import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { analyzeBasicString } from '../../src/rom/analyze-basic-string.mjs';
const base={pc:0x6635,sp:0xf000,hl:0xe100,bc:0x1234,de:0x5678,a:0,f:0};
test('creates descriptor for zero-terminated string',()=>{const m=new Memory();for(const [i,v] of [65,66,0].entries())m.write(0xe100+i,v);const s=analyzeBasicString(m,base);assert.equal(s.pc,0x6654);assert.deepEqual([m.read(0xf698),m.read(0xf699),m.read(0xf69a)],[2,0,0xe1]);});
test('quote terminator advances through character hook',()=>{const m=new Memory();m.write(0xff48,0xc9);for(const [i,v] of [65,34,32,66,0].entries())m.write(0xe100+i,v);const s=analyzeBasicString(m,base);assert.equal(s.pc,0x6654);assert.equal(m.read(0xf698),1);assert.equal(m.read(0xeffe),3);assert.equal(m.read(0xefff),0xe1);});
