import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('RUN restarts the BASIC random sequence',()=>{
 const source='10 PRINT RND(1):IF PEEK(&HC000)=0 THEN POKE &HC000,1:RUN\n20 END';
 const lines=runApplicationBasic(source).trim().split('\n');
 assert.equal(lines.length,2);
 assert.equal(lines[0],lines[1]);
});

test('restarting the same machine from the host resets the BASIC random sequence',async()=>{
 const {createMachine}=await import('../../src/experiments/application-basic/port6502/machine.mjs');
 const machine=createMachine({dialect:'msx'});machine.initialize();
 machine.loadText('10 PRINT RND(1);RND(1):END');
 machine.run();const first=machine.getOutput();
 machine.clearOutput();machine.run();
 assert.equal(machine.getOutput(),first);
});
