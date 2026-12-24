import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
import {createVirtualPrinter} from '../../src/experiments/application-basic/virtual-printer.mjs';
for(const mode of ['',' FOR OUTPUT'])test(`OPEN LPT:${mode} writes to the shared virtual printer`,()=>{
 const disk=createBrowserFiles({getItem(){throw Error('in-memory');}}),printer=createVirtualPrinter();const m=createMachine({...disk,dialect:'msx',writePrinter:printer.write});m.initialize();
 m.loadText(`10 LPRINT "A";:OPEN "LPT:"${mode} AS #1:PRINT #1,"B";:CLOSE #1:LPRINT "C":END`);m.run({maxStatements:100});
 assert.equal(printer.download().content,'ABC\r\n');assert.deepEqual(disk.listFiles(),[]);
});
test('PRINT# LPT uses printer width rather than screen width',()=>{
 const disk=createBrowserFiles({getItem(){throw Error('in-memory');}}),printer=createVirtualPrinter();const m=createMachine({...disk,dialect:'msx',writePrinter:printer.write,printerWidth:80});m.initialize();
 m.loadText('10 SCREEN 0:WIDTH 40:OPEN "LPT:" AS #1:PRINT #1,STRING$(80,65):CLOSE #1:END');m.run({maxStatements:100});
 assert.equal(printer.download().content,`${'A'.repeat(80)}\r\n`);
});
for(const name of ['PRN','LST'])test(`OPEN ${name} routes output to the virtual printer`,()=>{const disk=createBrowserFiles({getItem(){throw Error('in-memory');}}),printer=createVirtualPrinter();const m=createMachine({...disk,dialect:'msx',writePrinter:printer.write});m.initialize();m.loadText(`10 OPEN "${name}" AS #1:PRINT #1,"A":CLOSE #1:END`);m.run({maxStatements:100});assert.equal(printer.download().content,'A\r\n');assert.deepEqual(disk.listFiles(),[]);});
for(const name of ['PRN','LST'])test(`OPEN ${name} FOR APPEND routes output to the virtual printer`,()=>{const disk=createBrowserFiles({getItem(){throw Error('in-memory');}}),printer=createVirtualPrinter();const m=createMachine({...disk,dialect:'msx',writePrinter:printer.write});m.initialize();m.loadText(`10 OPEN "${name}" FOR APPEND AS #1:PRINT #1,"A":CLOSE #1:END`);m.run({maxStatements:100});assert.equal(printer.download().content,'A\r\n');assert.deepEqual(disk.listFiles(),[]);});
