import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
import {loadBloadRam} from '../../src/experiments/application-basic/port6502/msx-bload.mjs';
test('BLOAD without S copies a complete FE image into flat BASIC memory',()=>{const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('RAM.BIN',Uint8Array.of(254,0,195,2,195,0,195,11,22,33));const m=createMachine({...disk,dialect:'msx'});m.initialize();m.loadText('10 BLOAD "RAM.BIN":END');m.run({maxStatements:100});assert.deepEqual([...m.state.MEM.slice(0xc300,0xc303)],[11,22,33]);});
test('BLOAD RAM rejects an incomplete FE image before writing',()=>{const memory=new Uint8Array(65536);memory[0xc300]=99;assert.throws(()=>loadBloadRam({path:'BAD.BIN',memory,readFile:()=>Uint8Array.of(254,0,195,2,195,0,195,11)}),/обрезан/);assert.equal(memory[0xc300],99);});
test('BLOAD numeric offset relocates the FE image in flat BASIC memory',()=>{const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('RAM.BIN',Uint8Array.of(254,0,195,2,195,0,195,11,22,33));const m=createMachine({...disk,dialect:'msx'});m.initialize();m.loadText('10 BLOAD "RAM.BIN",3:END');m.run({maxStatements:100});assert.deepEqual([...m.state.MEM.slice(0xc303,0xc306)],[11,22,33]);});
test('BLOAD RAM rejects an offset beyond flat memory before writing',()=>{const memory=new Uint8Array(65536);memory[0xc300]=99;assert.throws(()=>loadBloadRam({path:'BAD.BIN',memory,offset:65535,readFile:()=>Uint8Array.of(254,0,195,2,195,0,195,11,22,33)}));assert.equal(memory[0xc300],99);});
