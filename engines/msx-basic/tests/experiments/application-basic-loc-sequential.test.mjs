import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
function machine(){const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('IN.TXT','ABC');const m=createMachine({...disk,dialect:'msx'});m.initialize();return m;}
test('LOC reports bytes buffered for a short sequential INPUT file',()=>{const m=machine();m.loadText('10 OPEN "IN.TXT" FOR INPUT AS #1:POKE &HC101,LOC(1)\n20 A$=INPUT$(1,#1):POKE &HC102,LOC(1):CLOSE #1:END');m.run({maxStatements:100});assert.deepEqual([m.state.MEM[0xc101],m.state.MEM[0xc102]],[3,3]);});
test('LOC reports no flushed 256-byte block for a short OUTPUT file',()=>{const m=machine();m.loadText('10 OPEN "OUT.TXT" FOR OUTPUT AS #1:PRINT #1,"A";:POKE &HC101,LOC(1):CLOSE #1:END');m.run({maxStatements:100});assert.equal(m.state.MEM[0xc101],0);});
