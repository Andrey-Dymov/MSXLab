import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
function setup(){const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});const m=createMachine({...disk,dialect:'msx'});m.initialize();return {disk,m};}
test('PRINT# writes to the random record buffer and updates FIELD',()=>{const {disk,m}=setup();m.loadText('10 OPEN "REC.DAT" AS #1 LEN=4:FIELD #1,4 AS A$\n20 PRINT #1,"AB";:POKE &HC101,ASC(A$):PUT #1,1\n30 PRINT #1,"C";:PUT #1,2:END');m.run({maxStatements:100});assert.equal(m.state.MEM[0xc101],65);assert.deepEqual([...disk.exportFile('REC.DAT')],[65,66,0,0,67,66,0,0]);});
test('PRINT# past a random record buffer raises FIELD overflow',()=>{const {disk,m}=setup();m.loadText('10 OPEN "REC.DAT" AS #1 LEN=2:ON ERROR GOTO 100\n20 PRINT #1,"ABC";:END\n100 POKE &HC100,ERR:PUT #1,1:END');m.run({maxStatements:100});assert.equal(m.state.MEM[0xc100],50);assert.deepEqual([...disk.exportFile('REC.DAT')],[65,66]);});
