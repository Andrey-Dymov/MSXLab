import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
function errorFor(expression,max){const m=createMachine({dialect:'msx'});m.initialize();const setup=max===undefined?'':`MAXFILES=${max}:`;m.loadText(`10 ${setup}ON ERROR GOTO 100:A=${expression}:END\n100 POKE &HC100,ERR:END`);m.run({maxStatements:100});return m.state.MEM[0xc100];}
for(const fn of ['EOF','LOF'])test(`${fn} checks the MAXFILES channel limit`,()=>{assert.equal(errorFor(`${fn}(2)`),52);assert.equal(errorFor(`${fn}(2)`,2),59);});
test('EOF checks the truncated channel against the default limit',()=>{assert.equal(errorFor('EOF(255.9)'),52);});
test('file statements reject a channel beyond MAXFILES',()=>{const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 ON ERROR GOTO 100:PRINT #2,"X":END\n100 POKE &HC100,ERR:END');m.run({maxStatements:100});assert.equal(m.state.MEM[0xc100],52);});
