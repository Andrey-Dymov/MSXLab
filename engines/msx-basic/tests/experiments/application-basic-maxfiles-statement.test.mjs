import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
function machine(){const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('ONE.TXT','A');const m=createMachine({...disk,dialect:'msx'});m.initialize();return m;}
test('MAXFILES clears variables and permits the selected channel',()=>{const m=machine();m.loadText('10 A=7:MAXFILES=2:POKE &HC101,A\n20 OPEN "ONE.TXT" FOR INPUT AS #2:B$=INPUT$(1,#2):CLOSE #2\n30 POKE &HC102,ASC(B$):END');m.run({maxStatements:100});assert.deepEqual([m.state.MEM[0xc101],m.state.MEM[0xc102]],[0,65]);});
test('default MAXFILES rejects opening channel two',()=>{const m=machine();m.loadText('10 ON ERROR GOTO 100:OPEN "ONE.TXT" FOR INPUT AS #2:END\n100 POKE &HC100,ERR:END');m.run({maxStatements:100});assert.equal(m.state.MEM[0xc100],52);});
