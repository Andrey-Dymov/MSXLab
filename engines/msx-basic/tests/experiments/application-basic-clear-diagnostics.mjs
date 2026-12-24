// Known CLEAR syntax gap: run after implementation, not a passing conformance claim.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const statement of ['CLEAR 300','CLEAR2048','CLEAR ,&HC000','CLEAR 300,&HC000']) test(statement,()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();m.loadText(`10 A=7:${statement}:PRINT A:END`);m.run({maxStatements:100});
 assert.doesNotMatch(m.getOutput(),/ERROR/);assert.match(m.getOutput(),/\b0\b/);
});
