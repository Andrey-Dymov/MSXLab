import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const mode of ['',' FOR OUTPUT'])test(`OPEN NUL:${mode} discards output without creating a file`,()=>{
 const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});const m=createMachine({...disk,dialect:'msx'});m.initialize();
 m.loadText(`10 OPEN "NUL:"${mode} AS #1:PRINT #1,"HIDDEN":CLOSE #1\n20 PRINT "VISIBLE":END`);m.run({maxStatements:100});
 assert.deepEqual(disk.listFiles(),[]);assert.doesNotMatch(m.getOutput(),/HIDDEN/);assert.match(m.getOutput(),/VISIBLE/);
});
test('OPEN NUL FOR INPUT is immediately at end of file',()=>{const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});const m=createMachine({...disk,dialect:'msx'});m.initialize();m.loadText('10 OPEN "NUL" FOR INPUT AS #1:IF EOF(1) THEN POKE &HC101,1\n20 CLOSE #1:END');m.run({maxStatements:100});assert.equal(m.state.MEM[0xc101],1);assert.deepEqual(disk.listFiles(),[]);});
test('OPEN NUL FOR APPEND discards output without a file',()=>{const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});const m=createMachine({...disk,dialect:'msx'});m.initialize();m.loadText('10 OPEN "NUL" FOR APPEND AS #1:PRINT #1,"A":CLOSE #1:END');m.run({maxStatements:100});assert.deepEqual(disk.listFiles(),[]);assert.equal(m.getOutput(),'');});
