import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
test('PRINT to a closed GRP channel sets MSX ERR 59',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();m.loadText('10 SCREEN 2:OPEN "GRP:" FOR OUTPUT AS #1:CLOSE #1\n20 ON ERROR GOTO 100:PRINT #1,"A"\n30 END\n100 POKE &HC1F1,ERR:END');m.run({maxStatements:100});
 assert.equal(m.state.MEM[0xc1f1],59);
});
