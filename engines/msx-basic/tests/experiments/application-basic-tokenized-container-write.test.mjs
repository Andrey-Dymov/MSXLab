import test from 'node:test';
import assert from 'node:assert/strict';
import {writeTokenizedContainer} from '../../src/experiments/application-basic/tokenized-container-write.mjs';
import {parseTokenizedContainer} from '../../src/experiments/application-basic/tokenized-container.mjs';

test('writer preserves encoded bodies and creates relocatable line links', () => {
  const lines=[{number:10,body:Uint8Array.of(0x91,34,65,34)},
    {number:20,body:Uint8Array.of(0x91,0x1c,0,1)}];
  const bytes=writeTokenizedContainer(lines), parsed=parseTokenizedContainer(bytes);
  assert.deepEqual(parsed.lines.map(line=>line.number),[10,20]);
  assert.deepEqual(parsed.lines.map(line=>[...line.body]),lines.map(line=>[...line.body]));
  assert.deepEqual(parsed.warnings,[]);assert.equal(parsed.lines[0].storedNext,0x800a);
  assert.deepEqual([...writeTokenizedContainer(lines,{includeFileMarker:false})],[...bytes.slice(1)]);
});

test('writer rejects malformed line bodies, line order and address overflow', () => {
  assert.throws(()=>writeTokenizedContainer([{number:10,body:Uint8Array.of(65,0,66)}]));
  assert.throws(()=>writeTokenizedContainer([{number:20,body:new Uint8Array()},{number:10,body:new Uint8Array()}]));
  assert.throws(()=>writeTokenizedContainer([{number:10,body:Uint8Array.of(65)}],{baseAddress:65530}));
});
