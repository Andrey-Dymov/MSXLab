import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeTokenizedProgram,TokenizedProgramLineError} from '../../src/experiments/application-basic/tokenized-program.mjs';
import {cases,malformed} from '../fixtures/tokenized-basic/synthetic.mjs';

for(const fixture of cases.filter(entry=>entry.lines && entry.name!=='double-bcd')) test(`decode program ${fixture.name}`,()=>{
  const result=decodeTokenizedProgram(fixture.bytes);
  assert.deepEqual(result.lines.map(({number,text})=>({number,text})),fixture.lines);
  assert.equal(result.source,fixture.lines.map(({number,text})=>`${number} ${text}\n`).join(''));
});
test('rejects double precision instead of silently losing its type',()=>{
  assert.throws(()=>decodeTokenizedProgram(cases.find(x=>x.name==='double-bcd').bytes), /double-precision/);
});
test('preserves line number and cause for unsupported runtime pointers',()=>{
  const bytes=Uint8Array.of(0xff,0x0b,0x80,10,0,0x89,0x20,0x0d,0x14,0x80,0,0,0);
  assert.throws(()=>decodeTokenizedProgram(bytes),error=>error instanceof TokenizedProgramLineError && error.line===10 && /Unresolved line pointer/.test(error.message));
});
test('reports malformed containers without attempting execution',()=>{
  for(const fixture of malformed)assert.throws(()=>decodeTokenizedProgram(fixture.bytes));
});
