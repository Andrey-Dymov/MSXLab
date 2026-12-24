import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const mode of ['',' FOR OUTPUT'])test(`OPEN CRT:${mode} writes to the BASIC screen`,()=>{
 const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});const m=createMachine({...disk,dialect:'msx'});m.initialize();
 m.loadText(`10 OPEN "CRT:"${mode} AS #1:PRINT #1,"A";:CLOSE #1:PRINT "B":END`);m.run({maxStatements:100});
 assert.match(m.getOutput(),/AB/);assert.deepEqual(disk.listFiles(),[]);
});
test('CRT output uses the screen width',()=>{
 const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});const m=createMachine({...disk,dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 0:WIDTH 40:OPEN "CRT:" AS #1:PRINT #1,STRING$(40,65);"B":CLOSE #1:END');m.run({maxStatements:100});
 assert.match(m.getOutput(),/A{40}\r?\nB/);
});
test('OPEN CON routes output to the screen',()=>{const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});const m=createMachine({...disk,dialect:'msx'});m.initialize();m.loadText('10 OPEN "CON" AS #1:PRINT #1,"HI":CLOSE #1:END');m.run({maxStatements:100});assert.match(m.getOutput(),/HI/);assert.deepEqual(disk.listFiles(),[]);});
test('OPEN CON FOR APPEND routes output to the screen',()=>{const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});const m=createMachine({...disk,dialect:'msx'});m.initialize();m.loadText('10 OPEN "CON" FOR APPEND AS #1:PRINT #1,"HI":CLOSE #1:END');m.run({maxStatements:100});assert.match(m.getOutput(),/HI/);assert.deepEqual(disk.listFiles(),[]);});
