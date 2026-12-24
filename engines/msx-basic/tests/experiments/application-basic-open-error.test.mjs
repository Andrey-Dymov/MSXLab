import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
test('OPEN a channel already open reports MSX ERR 54',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();m.loadText('10 SCREEN 2:OPEN "GRP:" AS #1:ON ERROR GOTO 100\n20 OPEN "GRP:" AS #1\n30 END\n100 POKE &HC1F1,ERR:END');m.run({maxStatements:100});
 assert.equal(m.state.MEM[0xc1f1],54);
});
