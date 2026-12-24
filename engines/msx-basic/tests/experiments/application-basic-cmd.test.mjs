import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
test('MSX CMD without an extension reports ERR 5',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();m.loadText('10 ON ERROR GOTO 100\n20 CMD 1\n30 END\n100 POKE &HC1F1,ERR:END');m.run({maxStatements:100});
 assert.equal(m.state.MEM[0xc1f1],5);
});
