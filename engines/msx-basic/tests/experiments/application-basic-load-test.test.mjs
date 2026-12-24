import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
test('direct LOAD of ASCII BASIC followed by RUN executes loaded program',()=>{
 const m=createMachine({dialect:'msx',readFile(name){return name==='PROBE.BAS'?'10 POKE &HC101,42:POKE &HC100,1:END\r\n':null;}});
 m.initialize();m.clearOutput();m.processLine('LOAD "PROBE.BAS"');m.processLine('RUN');
 assert.equal(m.state.MEM[0xc100],1);assert.equal(m.state.MEM[0xc101],42);
});
