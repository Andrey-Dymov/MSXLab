import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
function machine(source){const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('M.BAS',source);const m=createMachine({...disk,dialect:'msx'});m.initialize();return m;}
test('direct MERGE adds an ASCII line to the program',()=>{const m=machine('20 POKE &HC102,22\r\n');m.loadText('10 POKE &HC101,11\n30 END');m.processLine('MERGE "M.BAS"');m.processLine('RUN');assert.equal(m.state.MEM[0xc101],11);assert.equal(m.state.MEM[0xc102],22);});
test('direct MERGE replaces an existing numbered line',()=>{const m=machine('10 POKE &HC101,33\r\n');m.loadText('10 POKE &HC101,11\n20 END');m.processLine('MERGE "M.BAS"');m.processLine('RUN');assert.equal(m.state.MEM[0xc101],33);});
test('MERGE from a running program returns to command level',()=>{const m=machine('30 POKE &HC102,22:END\r\n');m.loadText('10 MERGE "M.BAS":POKE &HC101,99\n20 END');m.run({maxStatements:100});assert.equal(m.state.MEM[0xc101],0);assert.match(m.saveText(),/30 POKE/);});
test('MERGE reports ERR 61 for a tokenized BASIC file',()=>{
 const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('M.BAS',Uint8Array.of(255,1,128,10,0,129,0,0,0));
 const m=createMachine({...disk,dialect:'msx'});m.initialize();m.loadText('10 ON ERROR GOTO 100:MERGE "M.BAS":END\n100 POKE &HC101,ERR:END');m.run({maxStatements:100});assert.equal(m.state.MEM[0xc101],61);
});
