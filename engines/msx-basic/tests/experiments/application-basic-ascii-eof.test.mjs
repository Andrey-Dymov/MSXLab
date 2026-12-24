import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeBasicText} from '../../src/experiments/application-basic/runtime.mjs';

test('DOS EOF followed by CR/LF or padding ends ASCII BASIC input',()=>{
 const enc=new TextEncoder();for(const suffix of ['\x1a','\x1a\r\n','\x1a \t\r\n']) assert.equal(decodeBasicText(enc.encode('10 END\r\n'+suffix)),'10 END\r\n');
});
test('DOS EOF followed by non-padding remains an error',()=>{
 assert.throws(()=>decodeBasicText(new TextEncoder().encode('10 END\n\x1a20 END')),/управляющие/);
});
