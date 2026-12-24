import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {encodeMsxText} from '../../src/experiments/application-basic/msx-encoding.mjs';
test('LOAD accepts a byte-array text BASIC file with MSX characters and EOF',()=>{
 const bytes=encodeMsxText('10 PRINT "ПРИВЕТ"\r\n20 END\r\n\x1a');const m=createMachine({dialect:'msx',readProgramFile:()=>bytes});m.initialize();m.processLine('LOAD "SRC.BAS"');assert.match(m.saveText(),/10 PRINT "ПРИВЕТ"/);
});
test('MERGE accepts a byte-array text BASIC file',()=>{
 const bytes=encodeMsxText('20 PRINT "ТЕСТ"\r\n\x1a');const m=createMachine({dialect:'msx',readProgramFile:()=>bytes});m.initialize();m.loadText('10 PRINT "A"\n30 END');m.processLine('MERGE "SRC.BAS"');assert.match(m.saveText(),/20 PRINT "ТЕСТ"/);
});
test('LOAD rejects a BSAVE FE image as a BASIC source',()=>{
 const m=createMachine({dialect:'msx',readProgramFile:()=>Uint8Array.of(254,0,0,0,0,0,0)});m.initialize();assert.throws(()=>m.processLine('LOAD "X.BIN"'),/binary/i);
});
