import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
function machine(){const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('DATA.TXT','AB');const m=createMachine({...disk,dialect:'msx'});m.initialize();return m;}
test('OPEN can read the same file independently through two INPUT channels',()=>{const m=machine();m.loadText('10 MAXFILES=2:OPEN "DATA.TXT" FOR INPUT AS #1:OPEN "data.txt" FOR INPUT AS #2\n20 A$=INPUT$(1,#1):B$=INPUT$(1,#2):POKE &HC101,ASC(A$):POKE &HC102,ASC(B$):END');m.run({maxStatements:100});assert.deepEqual([m.state.MEM[0xc101],m.state.MEM[0xc102]],[65,65]);});
test('OPEN for OUTPUT rejects a file already open for INPUT',()=>{const m=machine();m.loadText('10 MAXFILES=2:OPEN "DATA.TXT" FOR INPUT AS #1:ON ERROR GOTO 100\n20 OPEN "data.txt" FOR OUTPUT AS #2:END\n100 POKE &HC100,ERR:END');m.run({maxStatements:100});assert.equal(m.state.MEM[0xc100],54);});
