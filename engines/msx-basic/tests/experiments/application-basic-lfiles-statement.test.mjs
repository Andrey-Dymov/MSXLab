import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
import {createVirtualPrinter} from '../../src/experiments/application-basic/virtual-printer.mjs';
test('LFILES prints filtered virtual file names without placing them on screen',()=>{
 const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('ONE.BAS','1');disk.importFile('TWO.TXT','2');
 const printer=createVirtualPrinter(),m=createMachine({...disk,dialect:'msx',writePrinter:printer.write});m.initialize();
 m.loadText('10 LFILES "*.BAS":PRINT "SCREEN":END');m.run({maxStatements:100});
 const printed=printer.download().content;assert.match(printed,/ONE\.BAS/);assert.doesNotMatch(printed,/TWO\.TXT/);assert.doesNotMatch(m.getOutput(),/ONE\.BAS/);assert.match(m.getOutput(),/SCREEN/);
});
