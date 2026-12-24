import test from 'node:test';
import assert from 'node:assert/strict';
import {parseUsingStringField,formatUsingStringField} from '../../src/experiments/application-basic/port6502/msx-using-string-fields.mjs';
const bytes=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
const str=b=>String.fromCharCode(...b);

test('USING recognizes first, whole and fixed string fields',()=>{
 assert.equal(str(formatUsingStringField(parseUsingStringField('!'),bytes('ABC'))),'A');
 assert.equal(str(formatUsingStringField(parseUsingStringField('&'),bytes('ABC'))),'ABC');
 const field=parseUsingStringField('\\  \\');assert.equal(field.width,4);
 assert.equal(str(formatUsingStringField(field,bytes('ABCDEF'))),'ABCD');
 assert.equal(str(formatUsingStringField(field,bytes('AB'))),'AB  ');
 assert.equal(parseUsingStringField('\\x\\'),null);
});

test('USING string format preserves literals and formats one pass',async()=>{
 const {parseUsingStringFormat,formatUsingStringPass}=await import('../../src/experiments/application-basic/port6502/msx-using-string-fields.mjs');
 const parts=parseUsingStringFormat('Name: ! / \\  \\');
 const result=formatUsingStringPass(parts,[bytes('Alice'),bytes('Bo')]);
 assert.equal(str(result.bytes),'Name: A / Bo  ');assert.equal(result.used,2);
 assert.equal(parseUsingStringFormat('##.#'),null);
 assert.equal(parseUsingStringFormat('literal only'),null);
});

test('USING repeats string format while values remain',async()=>{
 const {parseUsingStringFormat,formatUsingStrings}=await import('../../src/experiments/application-basic/port6502/msx-using-string-fields.mjs');
 assert.equal(str(formatUsingStrings(parseUsingStringFormat('!'),[bytes('Alpha'),bytes('Beta')])),'AB');
 assert.equal(str(formatUsingStrings(parseUsingStringFormat('& Pole '),[bytes('North'),bytes('South')])),'North Pole South Pole ');
 assert.equal(str(formatUsingStrings(parseUsingStringFormat('!'),[])),'');
});
