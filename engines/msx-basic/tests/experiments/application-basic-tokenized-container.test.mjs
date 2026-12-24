import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTokenizedContainer,TokenizedContainerError} from '../../src/experiments/application-basic/tokenized-container.mjs';
import {cases,malformed} from '../fixtures/tokenized-basic/synthetic.mjs';
for(const entry of cases)test(`container ${entry.name}`,()=>{
 const parsed=parseTokenizedContainer(entry.bytes);assert.deepEqual(parsed.lines.map(x=>x.number),[10,20]);assert.equal(parsed.endOffset,entry.bytes.length);
});
for(const entry of malformed)test(`reject ${entry.name}`,()=>assert.throws(()=>parseTokenizedContainer(entry.bytes),TokenizedContainerError));
test('stale pointers are diagnostic, not used as offsets',()=>{
 const data=cases[0].bytes.slice(), second=parseTokenizedContainer(data).lines[1].offset;
 data[second]=0x34;data[second+1]=0x12;
 const parsed=parseTokenizedContainer(data);assert.equal(parsed.lines.length,2);assert.equal(parsed.warnings[0]?.kind,'stale_pointer');
});
test('reject non-increasing numbers and unsupported internal token',()=>{
 const dup=cases[0].bytes.slice(), second=parseTokenizedContainer(dup).lines[1].offset;dup[second+2]=10;dup[second+3]=0;
 assert.throws(()=>parseTokenizedContainer(dup),TokenizedContainerError);
 const internal=cases[0].bytes.slice();internal[5]=0x1e;assert.throws(()=>parseTokenizedContainer(internal),TokenizedContainerError);
});
test('DATA and REM bytes are text, not numeric tokens',()=>{
 const data=Uint8Array.of(0xff,0x12,0x80,10,0,0x84,0x20,0x1c,0x3a,0x8f,0x1f,0,0,0);
 const parsed=parseTokenizedContainer(data);assert.equal(parsed.lines.length,1);assert.equal(parsed.lines[0].body.length,6);
});
test('implicit end-of-line closing quote is retained',()=>{
 const data=Uint8Array.of(0xff,0x0a,0x80,10,0,0x91,0x22,65,66,0,0,0);
 const parsed=parseTokenizedContainer(data);assert.equal(parsed.lines.length,1);assert.deepEqual([...parsed.lines[0].body],[0x91,0x22,65,66]);
});
