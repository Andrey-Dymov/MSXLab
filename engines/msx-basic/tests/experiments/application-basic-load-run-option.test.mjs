import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
function machine(){const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('NEXT.BAS','10 A$=INPUT$(1,#1):POKE &HC101,ASC(A$):END\r\n');disk.importFile('DATA.TXT','Q');const m=createMachine({...disk,dialect:'msx'});m.initialize();return m;}
test('LOAD file,R runs the loaded program while retaining open data channels',()=>{const m=machine();m.loadText('10 OPEN "DATA.TXT" FOR INPUT AS #1\n20 LOAD "NEXT.BAS",R\n30 POKE &HC101,99:END');m.run({maxStatements:100});assert.equal(m.state.MEM[0xc101],81);});
test('direct LOAD file,R runs loaded ASCII BASIC',()=>{const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('NEXT.BAS','10 POKE &HC102,42:END\r\n');const m=createMachine({...disk,dialect:'msx'});m.initialize();m.processLine('LOAD "NEXT.BAS",R');assert.equal(m.state.MEM[0xc102],42);});
